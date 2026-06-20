import { Copy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import type { RenewalStatus } from '../../types'
import { usePageMeta } from '../../hooks/usePageMeta'
import { copyText } from '../../utils/export'
import { formatDateTime, formatShortDate } from '../../utils/formatting'

const renewalStatusOptions: RenewalStatus[] = [
  'Drafted',
  'Sent',
  'Waiting on vendor',
  'Received',
]

const renewalTone = {
  Drafted: 'amber',
  Sent: 'watchlist',
  'Waiting on vendor': 'blocked',
  Received: 'ready',
} as const

const statusOrder: Record<RenewalStatus, number> = {
  Drafted: 4,
  Sent: 3,
  'Waiting on vendor': 2,
  Received: 1,
}

type RenewalFilter = 'All' | RenewalStatus

const buildTaskDraft = (
  vendorName: string,
  subject: string,
  body: string,
  dueDate: string,
) =>
  [
    `Vendor: ${vendorName}`,
    `Due date: ${formatShortDate(dueDate)}`,
    `Subject: ${subject}`,
    '',
    body,
  ].join('\n')

const RenewalEmailsPage = () => {
  usePageMeta(
    'Renewals',
    'Review renewal outreach, update task status, and copy follow-up drafts from the VendorCOI Tracker workspace.',
  )

  const { logAction, renewalTasks, updateRenewalTaskStatus, vendors } = useAppData()
  const [statusFilter, setStatusFilter] = useState<RenewalFilter>('All')
  const [feedback, setFeedback] = useState('')

  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors],
  )

  const rows = useMemo(() => {
    return [...renewalTasks]
      .filter((task) => statusFilter === 'All' || task.status === statusFilter)
      .sort((left, right) => {
        return (
          left.dueDate.localeCompare(right.dueDate) ||
          statusOrder[right.status] - statusOrder[left.status]
        )
      })
  }, [renewalTasks, statusFilter])

  const summary = useMemo(() => {
    return {
      drafted: renewalTasks.filter((task) => task.status === 'Drafted').length,
      sent: renewalTasks.filter((task) => task.status === 'Sent').length,
      waiting: renewalTasks.filter((task) => task.status === 'Waiting on vendor').length,
      received: renewalTasks.filter((task) => task.status === 'Received').length,
    }
  }, [renewalTasks])

  return (
    <section className="space-y-4">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">Renewal outreach</Badge>
            <h1 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Keep every renewal draft tied to the vendor and the due date.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Copy the outreach note, update the status when it goes out, and keep the response
              state visible until the new packet is back in the workspace.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="field-shell min-w-[12rem]">
              <label className="field-label" htmlFor="renewal-status-filter">
                Status
              </label>
              <select
                className="field-input"
                id="renewal-status-filter"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as RenewalFilter)
                }
              >
                <option value="All">All renewal states</option>
                {renewalStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <Link className="btn-secondary" to="/app/calendar">
              Open calendar
            </Link>
          </div>
        </div>

        {feedback ? (
          <div className="mt-5">
            <Badge tone="amber">{feedback}</Badge>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="metric-card">
            <p className="metric-label">Drafted</p>
            <p className="metric-value">{summary.drafted}</p>
            <p className="metric-copy">Renewals prepared but not yet sent.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Sent</p>
            <p className="metric-value">{summary.sent}</p>
            <p className="metric-copy">Requests already out to the vendor or broker.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Waiting</p>
            <p className="metric-value">{summary.waiting}</p>
            <p className="metric-copy">Outreach sent, but the corrected packet is still outstanding.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Received</p>
            <p className="metric-value">{summary.received}</p>
            <p className="metric-copy">Responses that are back and ready for document review.</p>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="panel-soft p-6 text-sm leading-7 text-[var(--ink-soft)]">
          No renewal tasks match the current filter.
        </div>
      ) : null}

      <div className="grid gap-4">
        {rows.map((task) => {
          const vendor = vendorMap.get(task.vendorId) ?? null

          return (
            <article className="paper-panel p-6" key={task.id}>
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={renewalTone[task.status]}>{task.status}</Badge>
                    {vendor ? (
                      <Badge
                        tone={
                          vendor.complianceStatus === 'Compliant'
                            ? 'ready'
                            : vendor.complianceStatus === 'Watch'
                              ? 'watchlist'
                              : 'blocked'
                        }
                      >
                        {vendor.complianceStatus}
                      </Badge>
                    ) : null}
                  </div>

                  <h2 className="mt-4 text-[1.9rem] leading-[1.04] text-[var(--ink-strong)]">
                    {vendor?.name ?? 'Unknown vendor'}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                    Due {formatShortDate(task.dueDate)} • owner {task.owner} • recipient{' '}
                    {task.recipient}
                  </p>
                </div>

                <div className="field-shell xl:min-w-[13rem]">
                  <label className="field-label" htmlFor={`renewal-status-${task.id}`}>
                    Update status
                  </label>
                  <select
                    className="field-input"
                    id={`renewal-status-${task.id}`}
                    value={task.status}
                    onChange={(event) => {
                      const nextStatus = event.target.value as RenewalStatus
                      updateRenewalTaskStatus(task.id, nextStatus)
                      setFeedback(`Updated ${vendor?.name ?? task.subject} to ${nextStatus.toLowerCase()}.`)
                    }}
                  >
                    {renewalStatusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div className="space-y-4">
                  <div className="subartifact-card">
                    <p className="eyebrow">Subject</p>
                    <p className="mt-3 text-sm font-semibold leading-7 text-[var(--ink-strong)]">
                      {task.subject}
                    </p>
                  </div>

                  <div className="subartifact-card">
                    <p className="eyebrow">Activity</p>
                    <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                      Last sent:{' '}
                      {task.lastSentAt ? formatDateTime(task.lastSentAt) : 'Not sent from this demo'}
                    </p>
                    <p className="mt-2 text-sm leading-7 text-[var(--ink-soft)]">
                      Last response:{' '}
                      {task.lastResponseAt
                        ? formatDateTime(task.lastResponseAt)
                        : 'No response recorded'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="subartifact-card">
                    <p className="eyebrow">Draft</p>
                    <div className="mt-3 rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-4 font-['IBM_Plex_Mono'] text-xs leading-6 text-[var(--ink-soft)] whitespace-pre-wrap">
                      {task.body}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      className="btn-secondary"
                      type="button"
                      onClick={async () => {
                        const copied = await copyText(
                          buildTaskDraft(
                            vendor?.name ?? 'Unknown vendor',
                            task.subject,
                            task.body,
                            task.dueDate,
                          ),
                        )

                        if (copied) {
                          logAction(
                            'Copied renewal draft',
                            vendor?.name ?? task.subject,
                            'Copied the renewal draft to the clipboard.',
                            'renewal',
                          )
                        }

                        setFeedback(
                          copied
                            ? `Copied the renewal draft for ${vendor?.name ?? task.subject}.`
                            : 'Could not copy the renewal draft.',
                        )
                      }}
                    >
                      <Copy size={16} />
                      Copy draft
                    </button>
                    <Link className="btn-ghost" to="/app/inbox">
                      Open inbox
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

export default RenewalEmailsPage
