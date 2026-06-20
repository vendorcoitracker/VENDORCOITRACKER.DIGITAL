import {
  ArrowRight,
  Copy,
  FileStack,
  RefreshCcw,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import { pricingPlans } from '../../data/mockData'
import { useAuthState } from '../../hooks/useAuthState'
import { usePageMeta } from '../../hooks/usePageMeta'
import { copyText } from '../../utils/export'
import { formatRelativeTime } from '../../utils/formatting'
import { riskRank, statusRank } from '../../utils/compliance'

const tabs = [
  { label: 'Vendors', to: '/app/vendors' },
  { label: 'Inbox', to: '/app/inbox' },
  { label: 'Requirements', to: '/app/requirements' },
  { label: 'Calendar', to: '/app/calendar' },
  { label: 'Risk board', to: '/app/risk-board' },
  { label: 'Renewals', to: '/app/renewals' },
  { label: 'Documents', to: '/app/documents' },
] as const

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

const DashboardLayout = () => {
  usePageMeta(
    'App',
    'Review vendor status, document gaps, renewal work, requirement templates, and audit activity inside the VendorCOI Tracker workspace.',
  )

  const {
    alerts,
    auditEntries,
    documents,
    organization,
    renewalTasks,
    resetWorkspace,
    restoreEmptyWorkspace,
    vendors,
    workspace,
    logAction,
  } = useAppData()
  const session = useAuthState()
  const [feedback, setFeedback] = useState('')

  const summary = useMemo(() => {
    const vendorsNeedingAttention = vendors.filter(
      (vendor) => vendor.complianceStatus !== 'Compliant',
    ).length
    const documentsNeedingAction = documents.filter(
      (document) => document.status !== 'Verified',
    ).length
    const activeRenewals = renewalTasks.filter((task) => task.status !== 'Received').length
    const priorityVendors = [...vendors]
      .sort((left, right) => {
        return (
          statusRank(right.complianceStatus) - statusRank(left.complianceStatus) ||
          riskRank(right.riskTier) - riskRank(left.riskTier) ||
          right.lastActivityAt.localeCompare(left.lastActivityAt)
        )
      })
      .slice(0, 4)

    return {
      vendorsNeedingAttention,
      documentsNeedingAction,
      activeRenewals,
      priorityVendors,
    }
  }, [documents, renewalTasks, vendors])

  const activePlan =
    pricingPlans.find((plan) => plan.id === (session?.planId ?? organization.planId)) ??
    pricingPlans[1]

  const copyInvite = async () => {
    const copied = await copyText(
      [
        `Join ${workspace.name} in VendorCOI Tracker`,
        '',
        `Workspace: ${workspace.name}`,
        `Company: ${session?.company ?? organization.name}`,
        `Plan: ${activePlan.name}`,
        '',
        'Sign in with your work email to review vendor status, renewal tasks, and the document inbox.',
      ].join('\n'),
    )

    setFeedback(copied ? 'Copied a teammate invite note.' : 'Could not copy the invite note.')

    if (copied) {
      logAction(
        'Prepared teammate invite',
        workspace.name,
        'Copied a workspace invite note for another compliance reviewer.',
        'workspace',
      )
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <section className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">App / workspace</Badge>
            <h1 className="mt-4 text-[3.4rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.5rem]">
              Run vendor compliance from one operating surface.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              VendorCOI Tracker helps businesses verify vendor insurance before work starts. It
              shows which vendors are covered, which certificates are expiring, what coverage is
              missing, and which vendors need attention first.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link className="btn-primary" to="/coi-checker">
              Open COI checker
              <ArrowRight size={16} />
            </Link>
            <button className="btn-secondary" type="button" onClick={copyInvite}>
              <Copy size={16} />
              Invite teammate
            </button>
            <button
              className="btn-ghost"
              type="button"
              onClick={() => {
                resetWorkspace()
                setFeedback('Restored the seeded vendor portfolio.')
              }}
            >
              <RefreshCcw size={16} />
              Reset sample data
            </button>
            <button
              className="btn-ghost"
              type="button"
              onClick={() => {
                restoreEmptyWorkspace()
                setFeedback('Cleared the workspace to a blank state.')
              }}
            >
              Start blank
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
            <p className="metric-label">Vendors in workspace</p>
            <p className="metric-value">{vendors.length}</p>
            <p className="metric-copy">Mapped across the active requirement library.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Needs attention</p>
            <p className="metric-value">{summary.vendorsNeedingAttention}</p>
            <p className="metric-copy">Watch or blocked vendors that still need action.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Documents in queue</p>
            <p className="metric-value">{summary.documentsNeedingAction}</p>
            <p className="metric-copy">Packets still waiting on review or correction.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Open renewals</p>
            <p className="metric-value">{summary.activeRenewals}</p>
            <p className="metric-copy">{activePlan.limit}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="panel-soft p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(200,91,73,0.22)] bg-[rgba(200,91,73,0.08)] text-[var(--alert)]">
                <TriangleAlert size={20} />
              </div>
              <div>
                <h2 className="text-[2.2rem] leading-[1] text-[var(--ink-strong)]">
                  Priority vendors
                </h2>
                <p className="field-helper">
                  Work the blocked and watch vendors first, with their next action already visible.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {summary.priorityVendors.length === 0 ? (
                <div className="rounded-[1.1rem] border border-dashed border-[var(--line)] p-4 text-sm leading-6 text-[var(--ink-soft)]">
                  No vendors are loaded yet. Save a packet from the COI checker to start the
                  workspace.
                </div>
              ) : null}

              {summary.priorityVendors.map((vendor) => (
                <div className="subartifact-card" key={vendor.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold text-[var(--ink-strong)]">
                        {vendor.name}
                      </p>
                      <p className="mt-1 text-sm text-[var(--ink-soft)]">
                        {vendor.category} • {vendor.segment}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Badge tone={statusTone[vendor.complianceStatus]}>
                        {vendor.complianceStatus}
                      </Badge>
                      <Badge tone={riskTone[vendor.riskTier]}>{vendor.riskTier} risk</Badge>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                    {vendor.nextAction}
                  </p>
                  <p className="mt-2 text-xs text-[var(--ink-soft)]">
                    Updated {formatRelativeTime(vendor.lastActivityAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-soft p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(15,124,130,0.22)] bg-[rgba(15,124,130,0.08)] text-[var(--signal)]">
                <FileStack size={20} />
              </div>
              <div>
                <h2 className="text-[2.2rem] leading-[1] text-[var(--ink-strong)]">
                  Recent audit
                </h2>
                <p className="field-helper">
                  Latest workspace changes across reviews, renewals, resets, and exports.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {auditEntries.slice(0, 6).map((entry) => (
                <div className="subartifact-card" key={entry.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--ink-strong)]">
                      {entry.action}
                    </p>
                    <p className="text-xs text-[var(--ink-soft)]">
                      {formatRelativeTime(entry.timestamp)}
                    </p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                    {entry.subject}: {entry.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-[1.2rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="text-[var(--signal)]" size={18} />
                <p className="text-sm font-semibold text-[var(--ink-strong)]">
                  Open alerts in scope
                </p>
              </div>
              <p className="mt-3 text-[2rem] leading-none text-[var(--ink-strong)]">
                {alerts.filter((alert) => alert.status !== 'Resolved').length}
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                Review the risk board and renewals queue when this number climbs.
              </p>
            </div>
          </div>
        </div>
      </section>

      <nav className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <NavLink
            className={({ isActive }) =>
              isActive
                ? 'binder-tab binder-tab-active whitespace-nowrap'
                : 'binder-tab whitespace-nowrap'
            }
            key={tab.to}
            to={tab.to}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  )
}

export default DashboardLayout
