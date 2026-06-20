import { format, parseISO } from 'date-fns'
import { CalendarClock } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import type { CertificateRecord, RenewalTask, Vendor } from '../../types'
import { usePageMeta } from '../../hooks/usePageMeta'
import { formatShortDate } from '../../utils/formatting'
import { getDaysToExpiry } from '../../utils/compliance'

interface CalendarItem {
  vendor: Vendor
  certificate: CertificateRecord
  renewalTask: RenewalTask | null
  daysToExpiry: number
}

const windowOptions = [30, 60, 90] as const

const urgencyTone = (daysToExpiry: number) => {
  if (daysToExpiry < 0) {
    return 'blocked' as const
  }

  if (daysToExpiry <= 30) {
    return 'watchlist' as const
  }

  return 'muted' as const
}

const buildUrgencyLabel = (daysToExpiry: number) => {
  if (daysToExpiry < 0) {
    return `Expired ${Math.abs(daysToExpiry)} days ago`
  }

  if (daysToExpiry === 0) {
    return 'Expires today'
  }

  return `Expires in ${daysToExpiry} days`
}

const CalendarPage = () => {
  usePageMeta(
    'Calendar',
    'Review upcoming COI expirations and renewal timing across the VendorCOI Tracker workspace.',
  )

  const { certificates, renewalTasks, vendors } = useAppData()
  const [windowFilter, setWindowFilter] = useState<(typeof windowOptions)[number]>(60)

  const certificateMap = useMemo(
    () => new Map(certificates.map((certificate) => [certificate.id, certificate])),
    [certificates],
  )
  const renewalTaskMap = useMemo(
    () => new Map(renewalTasks.map((task) => [task.vendorId, task])),
    [renewalTasks],
  )

  const rows = useMemo(() => {
    return vendors
      .flatMap((vendor): CalendarItem[] => {
        const certificate = vendor.certificateId
          ? certificateMap.get(vendor.certificateId) ?? null
          : null

        if (!certificate) {
          return []
        }

        const daysToExpiry = getDaysToExpiry(certificate.expirationDate)

        if (daysToExpiry === null || daysToExpiry > windowFilter) {
          return []
        }

        return [
          {
            vendor,
            certificate,
            renewalTask: renewalTaskMap.get(vendor.id) ?? null,
            daysToExpiry,
          },
        ]
      })
      .sort((left, right) => {
        return (
          left.daysToExpiry - right.daysToExpiry ||
          left.certificate.expirationDate.localeCompare(right.certificate.expirationDate)
        )
      })
  }, [certificateMap, renewalTaskMap, vendors, windowFilter])

  const summary = useMemo(() => {
    return {
      expiring30: vendors.filter((vendor) => {
        const certificate = vendor.certificateId
          ? certificateMap.get(vendor.certificateId) ?? null
          : null
        const daysToExpiry = certificate ? getDaysToExpiry(certificate.expirationDate) : null

        return daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= 30
      }).length,
      expired: rows.filter((row) => row.daysToExpiry < 0).length,
      blocked: rows.filter((row) => row.vendor.complianceStatus === 'Blocked').length,
      renewals: renewalTasks.filter((task) => task.status !== 'Received').length,
    }
  }, [certificateMap, renewalTasks, rows, vendors])

  const groupedRows = useMemo(() => {
    return rows.reduce((map, row) => {
      const label = format(parseISO(row.certificate.expirationDate), 'MMMM yyyy')
      const current = map.get(label) ?? []
      map.set(label, [...current, row])
      return map
    }, new Map<string, CalendarItem[]>())
  }, [rows])

  return (
    <section className="space-y-4">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">Expiration calendar</Badge>
            <h1 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Keep expiring COIs visible before they block the work.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Review the next 30, 60, or 90 days of expirations with the linked vendor status and
              renewal task already attached.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="field-shell min-w-[12rem]">
              <label className="field-label" htmlFor="calendar-window">
                Calendar window
              </label>
              <select
                className="field-input"
                id="calendar-window"
                value={windowFilter}
                onChange={(event) =>
                  setWindowFilter(Number(event.target.value) as (typeof windowOptions)[number])
                }
              >
                {windowOptions.map((days) => (
                  <option key={days} value={days}>
                    Next {days} days
                  </option>
                ))}
              </select>
            </div>

            <Link className="btn-secondary" to="/app/renewals">
              Open renewals
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="metric-card">
            <p className="metric-label">Expiring in 30 days</p>
            <p className="metric-value">{summary.expiring30}</p>
            <p className="metric-copy">Vendors that should already be in renewal outreach.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Expired</p>
            <p className="metric-value">{summary.expired}</p>
            <p className="metric-copy">Packets that should stay blocked until corrected.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Blocked vendors</p>
            <p className="metric-value">{summary.blocked}</p>
            <p className="metric-copy">Expirations or coverage gaps that still stop approvals.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Open renewals</p>
            <p className="metric-value">{summary.renewals}</p>
            <p className="metric-copy">Drafted, sent, or waiting responses still in flight.</p>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="panel-soft p-6 text-sm leading-7 text-[var(--ink-soft)]">
          No COI expirations fall inside the selected calendar window.
        </div>
      ) : null}

      <div className="space-y-4">
        {Array.from(groupedRows.entries()).map(([label, items]) => (
          <section className="paper-panel p-6" key={label}>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(15,124,130,0.22)] bg-[rgba(15,124,130,0.08)] text-[var(--signal)]">
                <CalendarClock size={20} />
              </div>
              <div>
                <h2 className="text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                  {label}
                </h2>
                <p className="field-helper">
                  {items.length} vendor packet{items.length === 1 ? '' : 's'} inside the selected
                  window.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4">
              {items.map((item) => (
                <article
                  className="subartifact-card"
                  key={`${item.vendor.id}-${item.certificate.id}`}
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div>
                      <div className="flex flex-wrap gap-2">
                        <Badge tone={urgencyTone(item.daysToExpiry)}>
                          {buildUrgencyLabel(item.daysToExpiry)}
                        </Badge>
                        <Badge
                          tone={
                            item.vendor.complianceStatus === 'Compliant'
                              ? 'ready'
                              : item.vendor.complianceStatus === 'Watch'
                                ? 'watchlist'
                                : 'blocked'
                          }
                        >
                          {item.vendor.complianceStatus}
                        </Badge>
                        {item.renewalTask ? (
                          <Badge tone="paper">{item.renewalTask.status}</Badge>
                        ) : null}
                      </div>

                      <h3 className="mt-4 text-[1.7rem] leading-[1.05] text-[var(--ink-strong)]">
                        {item.vendor.name}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                        {item.vendor.category} • {item.vendor.location} • expires{' '}
                        {formatShortDate(item.certificate.expirationDate)}
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[22rem]">
                      <div className="metric-card">
                        <p className="metric-label">Carrier</p>
                        <p className="metric-value metric-value-small">
                          {item.certificate.carrierName}
                        </p>
                        <p className="metric-copy">{item.certificate.policyNumber}</p>
                      </div>
                      <div className="metric-card">
                        <p className="metric-label">Renewal owner</p>
                        <p className="metric-value metric-value-small">
                          {item.renewalTask?.owner ?? 'Unassigned'}
                        </p>
                        <p className="metric-copy">
                          {item.renewalTask?.recipient ?? 'No renewal draft yet'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                    <div className="rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-4">
                      <p className="eyebrow">Next action</p>
                      <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                        {item.vendor.nextAction}
                      </p>
                    </div>

                    <div className="rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-4">
                      <p className="eyebrow">Renewal timing</p>
                      <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                        {item.renewalTask
                          ? `Task is ${item.renewalTask.status.toLowerCase()} and due ${formatShortDate(item.renewalTask.dueDate)}.`
                          : 'No renewal task exists yet. Save or update the packet from the checker to create one.'}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}

export default CalendarPage
