import { Copy, Download, Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  buildPortfolioSummary,
  copyText,
  exportDocumentsCsv,
  printVendorReport,
} from '../../utils/export'
import { formatRelativeTime, formatShortDate } from '../../utils/formatting'

const statusTone = {
  Verified: 'ready',
  'Pending review': 'amber',
  'Expiring soon': 'watchlist',
  Expired: 'blocked',
  Missing: 'blocked',
  'Needs endorsement': 'blocked',
} as const

const DocumentsPage = () => {
  usePageMeta(
    'Documents',
    'Review document counts, print vendor packets, and audit recent workspace activity in VendorCOI Tracker.',
  )

  const {
    alerts,
    auditEntries,
    certificates,
    documents,
    logAction,
    requirementProfiles,
    vendors,
  } = useAppData()
  const [feedback, setFeedback] = useState('')

  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors],
  )
  const certificateMap = useMemo(
    () => new Map(certificates.map((certificate) => [certificate.id, certificate])),
    [certificates],
  )
  const requirementMap = useMemo(
    () => new Map(requirementProfiles.map((profile) => [profile.id, profile])),
    [requirementProfiles],
  )
  const alertsByVendor = useMemo(() => {
    return alerts.reduce((map, alert) => {
      const current = map.get(alert.vendorId) ?? []
      map.set(alert.vendorId, [...current, alert])
      return map
    }, new Map<string, typeof alerts>())
  }, [alerts])

  const statusCounts = useMemo(() => {
    return {
      verified: documents.filter((document) => document.status === 'Verified').length,
      pending: documents.filter((document) => document.status === 'Pending review').length,
      expiring: documents.filter((document) => document.status === 'Expiring soon').length,
      blocked: documents.filter((document) =>
        ['Expired', 'Missing', 'Needs endorsement'].includes(document.status),
      ).length,
    }
  }, [documents])

  const vendorPackets = useMemo(() => {
    return vendors
      .map((vendor) => {
        const vendorDocuments = documents.filter((document) => document.vendorId === vendor.id)

        return {
          vendor,
          certificate: vendor.certificateId
            ? certificateMap.get(vendor.certificateId) ?? null
            : null,
          requirement: requirementMap.get(vendor.requirementProfileId) ?? null,
          alerts: alertsByVendor.get(vendor.id) ?? [],
          documents: vendorDocuments,
        }
      })
      .filter((packet) => packet.documents.length > 0)
      .sort((left, right) => {
        return right.vendor.lastActivityAt.localeCompare(left.vendor.lastActivityAt)
      })
  }, [alertsByVendor, certificateMap, documents, requirementMap, vendors])

  return (
    <section className="space-y-4">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">Documents and audit pack</Badge>
            <h1 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Keep the document counts and print-ready packets close to the audit trail.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Export the current inbox, copy a portfolio summary, or print a vendor packet without
              losing the latest workspace activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link className="btn-secondary" to="/app/vendors">
              Open vendors
            </Link>
            <button
              className="btn-primary"
              type="button"
              onClick={() => {
                exportDocumentsCsv(documents, vendorMap)
                logAction(
                  'Exported document packet list',
                  'Documents',
                  'Downloaded the document register as CSV.',
                  'export',
                )
                setFeedback('Downloaded the document register as CSV.')
              }}
            >
              <Download size={16} />
              Export CSV
            </button>
            <button
              className="btn-ghost"
              type="button"
              onClick={async () => {
                const copied = await copyText(buildPortfolioSummary(vendors, documents, alerts))

                if (copied) {
                  logAction(
                    'Copied portfolio packet summary',
                    'Documents',
                    'Copied the portfolio summary to the clipboard.',
                    'export',
                  )
                }

                setFeedback(
                  copied ? 'Copied the portfolio summary.' : 'Could not copy the summary.',
                )
              }}
            >
              <Copy size={16} />
              Copy summary
            </button>
          </div>
        </div>

        {feedback ? (
          <div className="mt-5">
            <Badge tone="amber">{feedback}</Badge>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="metric-card">
            <p className="metric-label">Verified</p>
            <p className="metric-value">{statusCounts.verified}</p>
            <p className="metric-copy">Documents currently clear for approval support.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Pending review</p>
            <p className="metric-value">{statusCounts.pending}</p>
            <p className="metric-copy">Files that still need a reviewer pass.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Expiring soon</p>
            <p className="metric-value">{statusCounts.expiring}</p>
            <p className="metric-copy">Documents tied to COIs inside the renewal window.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Blocked</p>
            <p className="metric-value">{statusCounts.blocked}</p>
            <p className="metric-copy">Expired, missing, or endorsement-gap records.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className="paper-panel p-6">
          <h2 className="text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
            Packet snapshot
          </h2>
          <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
            Use this as the front page of the audit packet before you drill into vendor-level
            packet detail.
          </p>

          <div className="mt-5 grid gap-3">
            {[
              { label: 'Verified', value: statusCounts.verified, tone: 'ready' as const },
              { label: 'Pending review', value: statusCounts.pending, tone: 'amber' as const },
              { label: 'Expiring soon', value: statusCounts.expiring, tone: 'watchlist' as const },
              { label: 'Blocked', value: statusCounts.blocked, tone: 'blocked' as const },
            ].map((item) => (
              <div
                className="flex items-center justify-between rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] px-4 py-3"
                key={item.label}
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ink-strong)]">{item.label}</p>
                  <p className="text-xs text-[var(--ink-soft)]">
                    {item.label === 'Blocked'
                      ? 'Needs correction before work starts.'
                      : 'Current workspace document count.'}
                  </p>
                </div>
                <Badge tone={item.tone}>{item.value}</Badge>
              </div>
            ))}
          </div>
        </section>

        <section className="paper-panel p-6">
          <h2 className="text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
            Recent audit
          </h2>
          <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
            The latest workspace actions that matter for an internal review or vendor compliance
            walkthrough.
          </p>

          <div className="mt-5 space-y-3">
            {auditEntries.slice(0, 6).map((entry) => (
              <article className="subartifact-card" key={entry.id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--ink-strong)]">{entry.action}</p>
                  <p className="text-xs text-[var(--ink-soft)]">
                    {formatRelativeTime(entry.timestamp)}
                  </p>
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                  {entry.subject}: {entry.detail}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4">
        {vendorPackets.map((packet) => (
          <article className="paper-panel p-6" key={packet.vendor.id}>
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge
                    tone={
                      packet.vendor.complianceStatus === 'Compliant'
                        ? 'ready'
                        : packet.vendor.complianceStatus === 'Watch'
                          ? 'watchlist'
                          : 'blocked'
                    }
                  >
                    {packet.vendor.complianceStatus}
                  </Badge>
                  <Badge tone="paper">{packet.vendor.segment}</Badge>
                </div>
                <h2 className="mt-4 text-[1.9rem] leading-[1.04] text-[var(--ink-strong)]">
                  {packet.vendor.name}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                  {packet.requirement?.name ?? 'Unknown requirement profile'} •{' '}
                  {packet.certificate
                    ? `${packet.certificate.carrierName} • expires ${formatShortDate(packet.certificate.expirationDate)}`
                    : 'No certificate linked'}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => {
                    printVendorReport(
                      packet.vendor,
                      packet.certificate,
                      packet.requirement,
                      packet.alerts,
                    )
                    logAction(
                      'Printed vendor packet',
                      packet.vendor.name,
                      'Opened the vendor packet for printing from the documents view.',
                      'export',
                    )
                    setFeedback(`Opened ${packet.vendor.name} for print.`)
                  }}
                >
                  <Printer size={16} />
                  Print packet
                </button>
                <Link className="btn-ghost" to="/app/renewals">
                  Open renewals
                </Link>
              </div>
            </div>

            <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
              <div className="subartifact-card">
                <p className="eyebrow">Documents in packet</p>
                <div className="mt-4 grid gap-3">
                  {packet.documents.map((document) => (
                    <div
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] px-3 py-2"
                      key={document.id}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--ink-strong)]">
                          {document.type}
                        </p>
                        <p className="text-xs text-[var(--ink-soft)]">
                          {document.fileName} • uploaded {formatShortDate(document.uploadedAt)}
                        </p>
                      </div>
                      <Badge tone={statusTone[document.status]}>{document.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div className="subartifact-card">
                <p className="eyebrow">Open vendor alerts</p>
                {packet.alerts.length === 0 ? (
                  <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                    No alerts are attached to this vendor right now.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2">
                    {packet.alerts.map((alert) => (
                      <div
                        className="rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] px-3 py-2"
                        key={alert.id}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-[var(--ink-strong)]">
                            {alert.title}
                          </p>
                          <Badge tone={alert.severity === 'Blocked' ? 'blocked' : 'watchlist'}>
                            {alert.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs leading-6 text-[var(--ink-soft)]">
                          Due {formatShortDate(alert.dueDate)} • {alert.source}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default DocumentsPage
