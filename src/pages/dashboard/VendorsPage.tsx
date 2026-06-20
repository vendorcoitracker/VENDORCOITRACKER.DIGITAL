import { Copy, Download, Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import type { ComplianceStatus, VendorSegment } from '../../types'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  buildPortfolioSummary,
  buildVendorBrief,
  copyText,
  exportVendorJson,
  exportVendorsCsv,
  printVendorReport,
} from '../../utils/export'
import {
  formatDateTime,
  formatRelativeTime,
  formatShortDate,
} from '../../utils/formatting'
import { riskRank, statusRank } from '../../utils/compliance'

const statusTone = {
  Compliant: 'ready',
  Watch: 'watchlist',
  Blocked: 'blocked',
} as const

const riskTone = {
  Low: 'ready',
  Moderate: 'watchlist',
  High: 'blocked',
  Critical: 'blocked',
} as const

const coverageTone = {
  Met: 'ready',
  Missing: 'blocked',
  'Below required': 'blocked',
  'Not required': 'muted',
} as const

type StatusFilter = 'All' | ComplianceStatus
type SegmentFilter = 'All' | VendorSegment
type ProfileFilter = 'All' | string

const VendorsPage = () => {
  usePageMeta(
    'Vendors',
    'Review vendor readiness, filter the vendor directory, and export or print vendor insurance packets from the VendorCOI Tracker workspace.',
  )

  const { alerts, certificates, documents, logAction, requirementProfiles, vendors } = useAppData()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [segmentFilter, setSegmentFilter] = useState<SegmentFilter>('All')
  const [profileFilter, setProfileFilter] = useState<ProfileFilter>('All')
  const [feedback, setFeedback] = useState('')

  const requirementMap = useMemo(
    () => new Map(requirementProfiles.map((profile) => [profile.id, profile])),
    [requirementProfiles],
  )
  const certificateMap = useMemo(
    () => new Map(certificates.map((certificate) => [certificate.id, certificate])),
    [certificates],
  )
  const alertsByVendor = useMemo(() => {
    return alerts.reduce((map, alert) => {
      const current = map.get(alert.vendorId) ?? []
      map.set(alert.vendorId, [...current, alert])
      return map
    }, new Map<string, typeof alerts>())
  }, [alerts])
  const documentsByVendor = useMemo(() => {
    return documents.reduce((map, document) => {
      const current = map.get(document.vendorId) ?? []
      map.set(document.vendorId, [...current, document])
      return map
    }, new Map<string, typeof documents>())
  }, [documents])

  const segmentOptions = useMemo(
    () => Array.from(new Set(vendors.map((vendor) => vendor.segment))),
    [vendors],
  )

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()

    return [...vendors]
      .filter((vendor) => {
        const haystack = [
          vendor.name,
          vendor.category,
          vendor.segment,
          vendor.location,
          vendor.serviceArea,
          vendor.primaryContact,
          vendor.contactEmail,
          vendor.nextAction,
          vendor.issues.join(' '),
          vendor.tags.join(' '),
        ]
          .join(' ')
          .toLowerCase()

        const matchesSearch = !query || haystack.includes(query)
        const matchesStatus =
          statusFilter === 'All' || vendor.complianceStatus === statusFilter
        const matchesSegment = segmentFilter === 'All' || vendor.segment === segmentFilter
        const matchesProfile =
          profileFilter === 'All' || vendor.requirementProfileId === profileFilter

        return matchesSearch && matchesStatus && matchesSegment && matchesProfile
      })
      .sort((left, right) => {
        return (
          statusRank(right.complianceStatus) - statusRank(left.complianceStatus) ||
          riskRank(right.riskTier) - riskRank(left.riskTier) ||
          right.lastActivityAt.localeCompare(left.lastActivityAt)
        )
      })
  }, [profileFilter, search, segmentFilter, statusFilter, vendors])

  return (
    <section className="space-y-4">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">Vendor directory</Badge>
            <h1 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Review the full vendor board without losing the packet detail.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Filter by status, segment, or requirement profile, then export or print the vendors
              that still need work before the schedule moves.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link className="btn-secondary" to="/coi-checker">
              Open checker
            </Link>
            <button
              className="btn-primary"
              type="button"
              onClick={() => {
                exportVendorsCsv(vendors, requirementMap)
                logAction(
                  'Exported vendor directory',
                  'Vendor board',
                  'Downloaded the current vendor directory as CSV.',
                  'export',
                )
                setFeedback('Downloaded the vendor directory as CSV.')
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
                    'Copied portfolio summary',
                    'Vendor board',
                    'Copied the vendor portfolio summary to the clipboard.',
                    'export',
                  )
                }
                setFeedback(copied ? 'Copied the portfolio summary.' : 'Could not copy the summary.')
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

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,0.6fr))]">
          <div className="field-shell">
            <label className="field-label" htmlFor="vendor-search">
              Search vendors
            </label>
            <input
              className="field-input"
              id="vendor-search"
              placeholder="Search vendor, contact, location, issue, or tag"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="field-shell">
            <label className="field-label" htmlFor="vendor-status-filter">
              Status
            </label>
            <select
              className="field-input"
              id="vendor-status-filter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
            >
              <option value="All">All statuses</option>
              <option value="Compliant">Compliant</option>
              <option value="Watch">Watch</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>

          <div className="field-shell">
            <label className="field-label" htmlFor="vendor-segment-filter">
              Buyer segment
            </label>
            <select
              className="field-input"
              id="vendor-segment-filter"
              value={segmentFilter}
              onChange={(event) =>
                setSegmentFilter(event.target.value as SegmentFilter)
              }
            >
              <option value="All">All segments</option>
              {segmentOptions.map((segment) => (
                <option key={segment} value={segment}>
                  {segment}
                </option>
              ))}
            </select>
          </div>

          <div className="field-shell">
            <label className="field-label" htmlFor="vendor-profile-filter">
              Requirement profile
            </label>
            <select
              className="field-input"
              id="vendor-profile-filter"
              value={profileFilter}
              onChange={(event) =>
                setProfileFilter(event.target.value as ProfileFilter)
              }
            >
              <option value="All">All profiles</option>
              {requirementProfiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="panel-soft p-6 text-sm leading-7 text-[var(--ink-soft)]">
          No vendors match the current filters.
        </div>
      ) : null}

      <div className="grid gap-4">
        {rows.map((vendor) => {
          const requirement = requirementMap.get(vendor.requirementProfileId) ?? null
          const certificate = vendor.certificateId
            ? certificateMap.get(vendor.certificateId) ?? null
            : null
          const vendorAlerts = alertsByVendor.get(vendor.id) ?? []
          const vendorDocuments = documentsByVendor.get(vendor.id) ?? []
          const coverageRows =
            certificate?.coverageResults.filter((coverage) => coverage.status !== 'Not required') ??
            []

          return (
            <article className="paper-panel p-6" key={vendor.id}>
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={statusTone[vendor.complianceStatus]}>
                      {vendor.complianceStatus}
                    </Badge>
                    <Badge tone={riskTone[vendor.riskTier]}>{vendor.riskTier} risk</Badge>
                    <Badge tone="paper">{vendor.segment}</Badge>
                  </div>

                  <h2 className="mt-4 text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                    {vendor.name}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                    {vendor.category} • {requirement?.name ?? 'Unknown requirement profile'}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[25rem]">
                  <div className="metric-card">
                    <p className="metric-label">Next review</p>
                    <p className="metric-value metric-value-small">
                      {vendor.nextReviewDate ? formatShortDate(vendor.nextReviewDate) : 'TBD'}
                    </p>
                    <p className="metric-copy">Updated {formatRelativeTime(vendor.lastActivityAt)}</p>
                  </div>
                  <div className="metric-card">
                    <p className="metric-label">Documents</p>
                    <p className="metric-value metric-value-small">{vendorDocuments.length}</p>
                    <p className="metric-copy">
                      {vendorAlerts.length} open alert{vendorAlerts.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="metric-card">
                    <p className="metric-label">Spend band</p>
                    <p className="metric-value metric-value-small">{vendor.spendBand}</p>
                    <p className="metric-copy">{vendor.serviceArea}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                <div className="space-y-4">
                  <div className="subartifact-card">
                    <p className="eyebrow">Next action</p>
                    <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                      {vendor.nextAction}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="subartifact-card">
                      <p className="eyebrow">Primary contact</p>
                      <p className="mt-3 text-base font-semibold text-[var(--ink-strong)]">
                        {vendor.primaryContact}
                      </p>
                      <p className="mt-1 text-sm text-[var(--ink-soft)]">{vendor.contactEmail}</p>
                    </div>

                    <div className="subartifact-card">
                      <p className="eyebrow">Location</p>
                      <p className="mt-3 text-base font-semibold text-[var(--ink-strong)]">
                        {vendor.location}
                      </p>
                      <p className="mt-1 text-sm text-[var(--ink-soft)]">{vendor.serviceArea}</p>
                    </div>
                  </div>

                  <div className="subartifact-card">
                    <p className="eyebrow">Open issues</p>
                    {vendor.issues.length === 0 ? (
                      <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                        No open issues on this vendor.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2 pl-5 text-sm leading-7 text-[var(--ink-soft)]">
                        {vendor.issues.map((issue) => (
                          <li key={issue}>{issue}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="subartifact-card">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="eyebrow">Packet snapshot</p>
                        <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                          {certificate
                            ? `${certificate.carrierName} • ${certificate.policyNumber}`
                            : 'No certificate linked yet'}
                        </p>
                      </div>
                      {certificate ? (
                        <Badge tone={statusTone[vendor.complianceStatus]}>
                          {certificate.reviewStatus}
                        </Badge>
                      ) : null}
                    </div>

                    {certificate ? (
                      <>
                        <p className="mt-3 text-sm text-[var(--ink-soft)]">
                          Effective {formatShortDate(certificate.effectiveDate)} • Expires{' '}
                          {formatShortDate(certificate.expirationDate)}
                        </p>
                        <div className="mt-4 grid gap-2">
                          {coverageRows.map((coverage) => (
                            <div
                              className="flex flex-wrap items-center justify-between gap-3 rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] px-3 py-2"
                              key={coverage.label}
                            >
                              <div>
                                <p className="text-sm font-semibold text-[var(--ink-strong)]">
                                  {coverage.label}
                                </p>
                                <p className="text-xs text-[var(--ink-soft)]">
                                  Required {coverage.requiredLimit > 0 ? coverage.requiredLimit.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : 'N/A'} • Provided{' '}
                                  {coverage.providedLimit > 0
                                    ? coverage.providedLimit.toLocaleString('en-US', {
                                        style: 'currency',
                                        currency: 'USD',
                                        maximumFractionDigits: 0,
                                      })
                                    : 'Not provided'}
                                </p>
                              </div>
                              <Badge tone={coverageTone[coverage.status]}>{coverage.status}</Badge>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                        Save a COI check to create the first packet for this vendor.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      className="btn-secondary"
                      type="button"
                      onClick={async () => {
                        const copied = await copyText(
                          buildVendorBrief(vendor, certificate, requirement, vendorAlerts),
                        )

                        if (copied) {
                          logAction(
                            'Copied vendor brief',
                            vendor.name,
                            'Copied the vendor status brief to the clipboard.',
                            'vendor',
                          )
                        }

                        setFeedback(
                          copied ? `Copied ${vendor.name}.` : `Could not copy ${vendor.name}.`,
                        )
                      }}
                    >
                      <Copy size={16} />
                      Copy brief
                    </button>
                    <button
                      className="btn-ghost"
                      type="button"
                      onClick={() => {
                        exportVendorJson(vendor, certificate, vendorDocuments, vendorAlerts)
                        logAction(
                          'Exported vendor packet',
                          vendor.name,
                          'Downloaded the vendor packet as JSON.',
                          'export',
                        )
                        setFeedback(`Downloaded ${vendor.name} as JSON.`)
                      }}
                    >
                      <Download size={16} />
                      Export JSON
                    </button>
                    <button
                      className="btn-ghost"
                      type="button"
                      onClick={() => {
                        printVendorReport(vendor, certificate, requirement, vendorAlerts)
                        logAction(
                          'Printed vendor packet',
                          vendor.name,
                          'Opened the vendor packet for printing.',
                          'export',
                        )
                        setFeedback(`Opened ${vendor.name} for print.`)
                      }}
                    >
                      <Printer size={16} />
                      Print packet
                    </button>
                  </div>

                  <div className="rounded-[1.2rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-4">
                    <p className="eyebrow">Latest review</p>
                    <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                      {certificate
                        ? `${certificate.source} • reviewed ${formatDateTime(certificate.lastReviewedAt)}`
                        : 'No review saved yet.'}
                    </p>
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

export default VendorsPage
