import { Copy, Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import type { DocumentStatus } from '../../types'
import { usePageMeta } from '../../hooks/usePageMeta'
import { copyText, exportDocumentsCsv } from '../../utils/export'
import {
  formatDateTime,
  formatRelativeTime,
  formatShortDate,
} from '../../utils/formatting'

const statusOptions: DocumentStatus[] = [
  'Pending review',
  'Verified',
  'Expiring soon',
  'Expired',
  'Missing',
  'Needs endorsement',
]

const statusTone = {
  Verified: 'ready',
  'Pending review': 'amber',
  'Expiring soon': 'watchlist',
  Expired: 'blocked',
  Missing: 'blocked',
  'Needs endorsement': 'blocked',
} as const

const statusPriority: Record<DocumentStatus, number> = {
  Expired: 6,
  Missing: 5,
  'Needs endorsement': 4,
  'Expiring soon': 3,
  'Pending review': 2,
  Verified: 1,
}

type StatusFilter = 'All' | DocumentStatus
type SourceFilter = 'All' | string

const buildDocumentNote = (
  vendorName: string,
  type: string,
  status: DocumentStatus,
  expiresAt: string | null,
) =>
  [
    `Vendor: ${vendorName}`,
    `Document: ${type}`,
    `Status: ${status}`,
    `Expires: ${expiresAt ? formatShortDate(expiresAt) : 'No expiration date'}`,
  ].join('\n')

const InboxPage = () => {
  usePageMeta(
    'Inbox',
    'Review COIs and endorsements in the VendorCOI Tracker inbox, update document status, and keep packet issues tied to the right vendor.',
  )

  const { certificates, documents, logAction, updateDocumentStatus, vendors } = useAppData()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('All')
  const [feedback, setFeedback] = useState('')

  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors],
  )
  const certificateMap = useMemo(
    () => new Map(certificates.map((certificate) => [certificate.id, certificate])),
    [certificates],
  )
  const sourceOptions = useMemo(
    () => Array.from(new Set(documents.map((document) => document.source))),
    [documents],
  )

  const rows = useMemo(() => {
    return [...documents]
      .filter((document) => {
        const matchesStatus =
          statusFilter === 'All' || document.status === statusFilter
        const matchesSource =
          sourceFilter === 'All' || document.source === sourceFilter

        return matchesStatus && matchesSource
      })
      .sort((left, right) => {
        const expiresLeft = left.expiresAt ?? ''
        const expiresRight = right.expiresAt ?? ''

        return (
          statusPriority[right.status] - statusPriority[left.status] ||
          expiresLeft.localeCompare(expiresRight) ||
          right.uploadedAt.localeCompare(left.uploadedAt)
        )
      })
  }, [documents, sourceFilter, statusFilter])

  const summary = useMemo(() => {
    return {
      pendingReview: documents.filter((document) => document.status === 'Pending review').length,
      needsEndorsement: documents.filter(
        (document) => document.status === 'Needs endorsement',
      ).length,
      expired: documents.filter((document) => document.status === 'Expired').length,
      verified: documents.filter((document) => document.status === 'Verified').length,
    }
  }, [documents])

  return (
    <section className="space-y-4">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">Document inbox</Badge>
            <h1 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Keep COIs and endorsements in one inbox.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Work the packet itself without losing the linked vendor, carrier, expiry date, and
              next action that depends on it.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link className="btn-secondary" to="/app/risk-board">
              Open risk board
            </Link>
            <button
              className="btn-primary"
              type="button"
              onClick={() => {
                exportDocumentsCsv(documents, vendorMap)
                logAction(
                  'Exported document inbox',
                  'Document inbox',
                  'Downloaded the current document queue as CSV.',
                  'export',
                )
                setFeedback('Downloaded the document inbox as CSV.')
              }}
            >
              <Download size={16} />
              Export CSV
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
            <p className="metric-label">Pending review</p>
            <p className="metric-value">{summary.pendingReview}</p>
            <p className="metric-copy">Fresh uploads still waiting on a reviewer.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Needs endorsement</p>
            <p className="metric-value">{summary.needsEndorsement}</p>
            <p className="metric-copy">Packets missing a required endorsement file.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Expired</p>
            <p className="metric-value">{summary.expired}</p>
            <p className="metric-copy">Documents tied to COIs that are no longer current.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Verified</p>
            <p className="metric-value">{summary.verified}</p>
            <p className="metric-copy">Packets that are ready to support approvals.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="field-shell">
            <label className="field-label" htmlFor="document-status-filter">
              Status
            </label>
            <select
              className="field-input"
              id="document-status-filter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
            >
              <option value="All">All document states</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="field-shell">
            <label className="field-label" htmlFor="document-source-filter">
              Source
            </label>
            <select
              className="field-input"
              id="document-source-filter"
              value={sourceFilter}
              onChange={(event) =>
                setSourceFilter(event.target.value as SourceFilter)
              }
            >
              <option value="All">All sources</option>
              {sourceOptions.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="panel-soft p-6 text-sm leading-7 text-[var(--ink-soft)]">
          No documents match the current filters.
        </div>
      ) : null}

      <div className="grid gap-4">
        {rows.map((document) => {
          const vendor = vendorMap.get(document.vendorId) ?? null
          const certificate = document.certificateId
            ? certificateMap.get(document.certificateId) ?? null
            : null

          return (
            <article className="paper-panel p-6" key={document.id}>
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={statusTone[document.status]}>{document.status}</Badge>
                    <Badge tone="paper">{document.type}</Badge>
                  </div>

                  <h2 className="mt-4 text-[1.9rem] leading-[1.04] text-[var(--ink-strong)]">
                    {vendor?.name ?? 'Unknown vendor'}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                    {document.fileName}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[25rem]">
                  <div className="metric-card">
                    <p className="metric-label">Uploaded</p>
                    <p className="metric-value metric-value-small">
                      {formatShortDate(document.uploadedAt)}
                    </p>
                    <p className="metric-copy">{formatRelativeTime(document.uploadedAt)}</p>
                  </div>
                  <div className="metric-card">
                    <p className="metric-label">Expires</p>
                    <p className="metric-value metric-value-small">
                      {document.expiresAt ? formatShortDate(document.expiresAt) : 'N/A'}
                    </p>
                    <p className="metric-copy">{document.source}</p>
                  </div>
                  <div className="field-shell">
                    <label className="field-label" htmlFor={`doc-status-${document.id}`}>
                      Update status
                    </label>
                    <select
                      className="field-input"
                      id={`doc-status-${document.id}`}
                      value={document.status}
                      onChange={(event) => {
                        const nextStatus = event.target.value as DocumentStatus
                        updateDocumentStatus(document.id, nextStatus)
                        setFeedback(
                          `Updated ${document.fileName} to ${nextStatus.toLowerCase()}.`,
                        )
                      }}
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div className="space-y-4">
                  <div className="subartifact-card">
                    <p className="eyebrow">Vendor context</p>
                    <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                      {vendor
                        ? `${vendor.category} • ${vendor.location} • ${vendor.nextAction}`
                        : 'Vendor details are not available for this record.'}
                    </p>
                  </div>

                  <div className="subartifact-card">
                    <p className="eyebrow">Carrier details</p>
                    <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                      {certificate
                        ? `${certificate.carrierName} • ${certificate.policyNumber} • reviewed ${formatDateTime(certificate.lastReviewedAt)}`
                        : 'No linked certificate metadata for this file.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="subartifact-card">
                    <p className="eyebrow">Review guidance</p>
                    <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                      {document.status === 'Verified'
                        ? 'This document is ready to support the vendor review.'
                        : document.status === 'Pending review'
                          ? 'Confirm the named insured, dates, and carrier details before approval.'
                          : document.status === 'Expiring soon'
                            ? 'Keep the packet visible until the updated certificate arrives.'
                            : document.status === 'Needs endorsement'
                              ? 'Request the missing endorsement and keep the vendor in review.'
                              : 'Hold work until the corrected packet is uploaded and reviewed.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      className="btn-secondary"
                      type="button"
                      onClick={async () => {
                        const copied = await copyText(
                          buildDocumentNote(
                            vendor?.name ?? 'Unknown vendor',
                            document.type,
                            document.status,
                            document.expiresAt,
                          ),
                        )

                        if (copied) {
                          logAction(
                            'Copied document note',
                            document.fileName,
                            'Copied the document review note to the clipboard.',
                            'document',
                          )
                        }

                        setFeedback(
                          copied
                            ? `Copied note for ${document.fileName}.`
                            : `Could not copy note for ${document.fileName}.`,
                        )
                      }}
                    >
                      <Copy size={16} />
                      Copy note
                    </button>
                    <Link className="btn-ghost" to="/app/vendors">
                      Open vendor board
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default InboxPage
