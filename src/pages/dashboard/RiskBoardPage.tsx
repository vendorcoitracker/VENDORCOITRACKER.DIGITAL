import { Copy, RefreshCcw, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import type { AlertStatus, ComplianceAlert } from '../../types'
import { usePageMeta } from '../../hooks/usePageMeta'
import { copyText } from '../../utils/export'
import { formatRelativeTime, formatShortDate } from '../../utils/formatting'
import { riskRank } from '../../utils/compliance'

const alertStatusOptions: AlertStatus[] = ['Open', 'Monitoring', 'Resolved']

const alertStatusOrder: Record<AlertStatus, number> = {
  Open: 3,
  Monitoring: 2,
  Resolved: 1,
}

const sourceTone = {
  Expiry: 'watchlist',
  Coverage: 'blocked',
  Endorsement: 'blocked',
  Document: 'amber',
} as const

const buildRiskSummary = (alerts: ComplianceAlert[], vendorNames: Map<string, string>) =>
  [
    'VendorCOI Tracker risk summary',
    '',
    ...alerts.map(
      (alert) =>
        `- ${vendorNames.get(alert.vendorId) ?? 'Unknown vendor'}: ${alert.title} (${alert.status})`,
    ),
  ].join('\n')

const RiskBoardPage = () => {
  usePageMeta(
    'Risk Board',
    'Review blocked and watch alerts, update their status, and keep high-risk vendor issues visible in VendorCOI Tracker.',
  )

  const { alerts, logAction, updateAlertStatus, vendors } = useAppData()
  const [feedback, setFeedback] = useState('')

  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors],
  )

  const sortedAlerts = useMemo(() => {
    return [...alerts].sort((left, right) => {
      const severityCompare = Number(right.severity === 'Blocked') - Number(left.severity === 'Blocked')

      return (
        severityCompare ||
        alertStatusOrder[right.status] - alertStatusOrder[left.status] ||
        left.dueDate.localeCompare(right.dueDate)
      )
    })
  }, [alerts])

  const blockedAlerts = sortedAlerts.filter((alert) => alert.severity === 'Blocked')
  const watchAlerts = sortedAlerts.filter((alert) => alert.severity === 'Watch')

  const highRiskVendors = useMemo(() => {
    return [...vendors]
      .filter((vendor) => riskRank(vendor.riskTier) >= riskRank('High'))
      .sort((left, right) => {
        return (
          riskRank(right.riskTier) - riskRank(left.riskTier) ||
          right.lastActivityAt.localeCompare(left.lastActivityAt)
        )
      })
  }, [vendors])

  return (
    <section className="space-y-4">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">Risk board</Badge>
            <h1 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Keep every blocked or watch item on one board.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Expired COIs, missing coverage, endorsement gaps, and document issues stay tied to
              the vendor and the next action that should happen.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link className="btn-secondary" to="/app/renewals">
              Open renewals
            </Link>
            <button
              className="btn-primary"
              type="button"
              onClick={async () => {
                const copied = await copyText(
                  buildRiskSummary(
                    blockedAlerts.filter((alert) => alert.status !== 'Resolved'),
                    new Map(vendors.map((vendor) => [vendor.id, vendor.name])),
                  ),
                )

                if (copied) {
                  logAction(
                    'Copied risk summary',
                    'Risk board',
                    'Copied the blocked vendor summary to the clipboard.',
                    'export',
                  )
                }

                setFeedback(
                  copied ? 'Copied the blocked vendor summary.' : 'Could not copy the risk summary.',
                )
              }}
            >
              <Copy size={16} />
              Copy blocked list
            </button>
            <button
              className="btn-ghost"
              type="button"
              onClick={() => {
                logAction(
                  'Refreshed risk priorities',
                  'Risk board',
                  'Logged a manual review of the current blocked and watch items.',
                  'workspace',
                )
                setFeedback('Logged a risk board review.')
              }}
            >
              <RefreshCcw size={16} />
              Refresh priorities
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
            <p className="metric-label">Blocked alerts</p>
            <p className="metric-value">{blockedAlerts.length}</p>
            <p className="metric-copy">Issues that should keep the vendor from approval.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Watch alerts</p>
            <p className="metric-value">{watchAlerts.length}</p>
            <p className="metric-copy">Items inside the renewal window or under review.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">High-risk vendors</p>
            <p className="metric-value">{highRiskVendors.length}</p>
            <p className="metric-copy">High or critical vendors that need closer tracking.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Resolved</p>
            <p className="metric-value">
              {alerts.filter((alert) => alert.status === 'Resolved').length}
            </p>
            <p className="metric-copy">Issues already closed out in the workspace.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {[
          {
            title: 'Blocked',
            copy: 'Coverage gaps, missing endorsements, expired certificates, and other items that should stop work.',
            alerts: blockedAlerts,
          },
          {
            title: 'Watch',
            copy: 'Items inside the renewal window or still being monitored after review.',
            alerts: watchAlerts,
          },
        ].map((lane) => (
          <section className="paper-panel p-6" key={lane.title}>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(200,91,73,0.22)] bg-[rgba(200,91,73,0.08)] text-[var(--alert)]">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h2 className="text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                  {lane.title}
                </h2>
                <p className="field-helper">{lane.copy}</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {lane.alerts.length === 0 ? (
                <div className="rounded-[1.1rem] border border-dashed border-[var(--line)] p-4 text-sm leading-6 text-[var(--ink-soft)]">
                  No {lane.title.toLowerCase()} alerts are open right now.
                </div>
              ) : null}

              {lane.alerts.map((alert) => {
                const vendor = vendorMap.get(alert.vendorId) ?? null

                return (
                  <article className="subartifact-card" key={alert.id}>
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone={lane.title === 'Blocked' ? 'blocked' : 'watchlist'}>
                            {alert.severity}
                          </Badge>
                          <Badge tone={sourceTone[alert.source]}>{alert.source}</Badge>
                          <Badge
                            tone={
                              alert.status === 'Resolved'
                                ? 'ready'
                                : alert.status === 'Monitoring'
                                  ? 'watchlist'
                                  : 'blocked'
                            }
                          >
                            {alert.status}
                          </Badge>
                        </div>

                        <h3 className="mt-4 text-[1.6rem] leading-[1.05] text-[var(--ink-strong)]">
                          {alert.title}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                          {vendor?.name ?? 'Unknown vendor'} • due {formatShortDate(alert.dueDate)}
                        </p>
                      </div>

                      <div className="field-shell xl:min-w-[13rem]">
                        <label className="field-label" htmlFor={`alert-status-${alert.id}`}>
                          Update status
                        </label>
                        <select
                          className="field-input"
                          id={`alert-status-${alert.id}`}
                          value={alert.status}
                          onChange={(event) => {
                            const nextStatus = event.target.value as AlertStatus
                            updateAlertStatus(alert.id, nextStatus)
                            setFeedback(`Updated ${alert.title} to ${nextStatus.toLowerCase()}.`)
                          }}
                        >
                          {alertStatusOptions.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                      <div className="rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-4">
                        <p className="eyebrow">Detail</p>
                        <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                          {alert.detail}
                        </p>
                      </div>

                      <div className="rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-4">
                        <p className="eyebrow">Owner and follow-up</p>
                        <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                          {alert.owner} owns this item.{' '}
                          {vendor ? vendor.nextAction : 'Review the linked vendor record for next steps.'}
                        </p>
                        <p className="mt-2 text-xs text-[var(--ink-soft)]">
                          Vendor updated{' '}
                          {vendor ? formatRelativeTime(vendor.lastActivityAt) : 'recently'}
                        </p>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      <section className="paper-panel p-6">
        <h2 className="text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
          High-risk vendor watchlist
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--ink-soft)]">
          These vendors are carrying the heaviest risk tier in the current workspace and should
          stay visible until the packet is corrected or the exception path is documented.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {highRiskVendors.map((vendor) => (
            <article className="subartifact-card" key={vendor.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-[var(--ink-strong)]">{vendor.name}</p>
                  <p className="mt-1 text-sm text-[var(--ink-soft)]">
                    {vendor.category} • {vendor.location}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={vendor.complianceStatus === 'Blocked' ? 'blocked' : 'watchlist'}>
                    {vendor.complianceStatus}
                  </Badge>
                  <Badge tone="blocked">{vendor.riskTier} risk</Badge>
                </div>
              </div>

              <ul className="mt-4 space-y-2 pl-5 text-sm leading-7 text-[var(--ink-soft)]">
                {vendor.issues.length > 0 ? (
                  vendor.issues.map((issue) => <li key={issue}>{issue}</li>)
                ) : (
                  <li>No issue list on file.</li>
                )}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </section>
  )
}

export default RiskBoardPage
