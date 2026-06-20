import {
  ArrowRight,
  CalendarClock,
  ClipboardList,
  FileWarning,
  ShieldAlert,
  ShieldCheck,
  Store,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import ComplianceOrbitScene from '../components/ComplianceOrbitScene'
import FAQAccordion from '../components/FAQAccordion'
import ScannerWorkbench from '../components/ScannerWorkbench'
import { useAppData } from '../context/AppDataContext'
import {
  audienceSpotlights,
  checkerScenarioOptions,
  faqItems,
  pricingPlans,
  testimonials,
} from '../data/mockData'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatCompactNumber } from '../utils/formatting'

const problemCards = [
  {
    icon: <CalendarClock className="text-[var(--amber)]" size={22} />,
    title: 'Expiring COIs hide in inboxes until the schedule is already at risk.',
    copy:
      'Most teams feel the problem only when work is about to start and the packet still is not approved.',
  },
  {
    icon: <FileWarning className="text-[var(--alert)]" size={22} />,
    title: 'Coverage gaps and missing endorsements are easy to miss under time pressure.',
    copy:
      'A certificate can look complete at a glance while still missing the exact contractual protection the site requires.',
  },
  {
    icon: <ShieldAlert className="text-[var(--signal)]" size={22} />,
    title: 'Vendor status often lives in spreadsheets that nobody fully trusts.',
    copy:
      'Operations teams need one place to see who is clear, who is expiring, and who should stay blocked.',
  },
] as const

const featureCards = [
  {
    title: 'Live vendor board',
    copy:
      'Keep one board for compliant, expiring, and blocked vendors instead of stitching together spreadsheets and email threads.',
  },
  {
    title: 'COI checker',
    copy:
      'Compare coverage limits, dates, and endorsement flags against the right requirement profile before the vendor is released.',
  },
  {
    title: 'Renewal reminders',
    copy:
      'Generate follow-up drafts when a certificate enters the review window or comes back with missing items.',
  },
  {
    title: 'Requirement templates',
    copy:
      'Keep different insurance rules for properties, venues, construction programs, and smaller service vendor programs.',
  },
] as const

const workflowSteps = [
  {
    title: 'Choose the right requirement profile',
    copy:
      'Start with the vendor class that actually matches the work being done, not one generic insurance checklist for everyone.',
  },
  {
    title: 'Run the packet through the checker',
    copy:
      'Review coverage limits, dates, and endorsements in one pass so missing items show up immediately.',
  },
  {
    title: 'Save the result into the workspace',
    copy:
      'Every review becomes a vendor status record, document record, renewal task, and audit entry in the same system.',
  },
  {
    title: 'Work the exceptions before work starts',
    copy:
      'Use the risk board and renewal queue to keep blocked vendors from slipping into the schedule.',
  },
] as const

const HomePage = () => {
  usePageMeta(
    'VendorCOI Tracker',
    'VendorCOI Tracker helps businesses verify vendor insurance before work starts. See who is covered, what is expiring, what is missing, and which vendors need attention first.',
  )

  const { alerts, documents, requirementProfiles, renewalTasks, vendors } = useAppData()

  const summary = useMemo(() => {
    const approved = vendors.filter((vendor) => vendor.complianceStatus === 'Compliant').length
    const watch = vendors.filter((vendor) => vendor.complianceStatus === 'Watch').length
    const blocked = vendors.filter((vendor) => vendor.complianceStatus === 'Blocked').length
    const pendingDocuments = documents.filter((document) => document.status !== 'Verified').length

    return {
      approved,
      watch,
      blocked,
      pendingDocuments,
    }
  }, [documents, vendors])

  return (
    <div className="space-y-16 pb-16">
      <section className="hero-panel overflow-hidden px-5 py-6 sm:px-8 sm:py-8 xl:px-10 xl:py-10">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="flex flex-col">
            <Badge tone="amber">Vendor insurance readiness</Badge>
            <h1 className="mt-5 max-w-[15ch] text-[3.4rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.2rem] xl:text-[4.9rem]">
              Clear vendor insurance before work starts.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--ink-soft)]">
              VendorCOI Tracker helps businesses verify vendor insurance before work starts. It
              shows which vendors are covered, which certificates are expiring, what coverage is
              missing, and which vendors need attention first.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="btn-primary" to="/coi-checker">
                Open COI checker
                <ArrowRight size={16} />
              </Link>
              <Link className="btn-secondary" to="/contact">
                Book demo
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {[
                'Built for property managers, venues, construction, and small ops teams',
                'Local demo workspace with saved vendor records',
                'Renewal drafts, document queue, and risk board in one flow',
              ].map((item) => (
                <span className="hero-chip" key={item}>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
            <div className="panel-soft overflow-hidden p-4 sm:p-5">
              <div className="grid gap-4">
                <div className="min-h-[320px] rounded-[1.6rem] border border-[var(--line)] bg-[rgba(255,255,255,0.7)] p-2">
                  <ComplianceOrbitScene />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="subartifact-card">
                    <p className="eyebrow text-[var(--signal)]">Current portfolio</p>
                    <p className="mt-3 text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                      {formatCompactNumber(vendors.length)} vendors mapped across{' '}
                      {formatCompactNumber(requirementProfiles.length)} requirement profiles.
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                      {summary.approved} approved, {summary.watch} in watch, and {summary.blocked}{' '}
                      blocked in the seeded workspace.
                    </p>
                  </div>
                  <div className="subartifact-card">
                    <div className="flex items-center gap-3">
                      <ClipboardList className="text-[var(--amber)]" size={18} />
                      <p className="text-sm font-semibold text-[var(--ink-strong)]">
                        Proof in the workflow
                      </p>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                      {alerts.length} open alerts, {renewalTasks.length} renewal tasks, and{' '}
                      {summary.pendingDocuments} documents needing action stay connected to the
                      same saved packet reviews.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <ScannerWorkbench compact initialDraft={checkerScenarioOptions[0].draft} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {audienceSpotlights.map((spotlight) => (
          <article className="paper-panel overflow-hidden" key={spotlight.title}>
            <div className="aspect-[1.25] overflow-hidden">
              <img
                alt={spotlight.title}
                className="h-full w-full object-cover"
                src={spotlight.image}
              />
            </div>
            <div className="p-5">
              <p className="eyebrow text-[var(--signal)]">{spotlight.segment}</p>
              <h2 className="mt-3 text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                {spotlight.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                {spotlight.copy}
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
        <div className="dark-panel p-6 sm:p-8">
          <Badge tone="amber">Why teams replace the spreadsheet</Badge>
          <h2 className="mt-4 text-[3rem] leading-[1.02] text-white sm:text-[3.8rem]">
            The problem is not the certificate. The problem is losing the decision.
          </h2>
          <p className="mt-4 text-sm leading-7 text-[rgba(236,244,247,0.74)]">
            A vendor packet moves through operations, accounting, brokers, site managers, and
            sometimes legal. Without one operational record, nobody is sure whether the vendor is
            actually ready to work.
          </p>
        </div>

        <div className="grid gap-4">
          {problemCards.map((card) => (
            <article className="panel-soft p-5" key={card.title}>
              <div className="flex items-center gap-3">{card.icon}</div>
              <h3 className="mt-4 text-[2rem] leading-[1.04] text-[var(--ink-strong)]">
                {card.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{card.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel p-6 sm:p-8">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <Badge tone="paper">What the product covers</Badge>
            <h2 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.9rem]">
              A vendor compliance workspace that matches how the review actually happens.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[var(--ink-soft)]">
              Keep the checker, requirement templates, vendor board, document inbox, risk board,
              and renewal queue inside one product so the review does not have to be rebuilt every
              time a packet changes.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {featureCards.map((card) => (
              <article className="subartifact-card" key={card.title}>
                <h3 className="text-[1.55rem] leading-[1.04] text-[var(--ink-strong)]">
                  {card.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{card.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-4">
        {workflowSteps.map((step, index) => (
          <article className="paper-panel p-5" key={step.title}>
            <p className="eyebrow text-[var(--signal)]">Step {index + 1}</p>
            <h2 className="mt-3 text-[2rem] leading-[1.04] text-[var(--ink-strong)]">
              {step.title}
            </h2>
            <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{step.copy}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="panel p-6 sm:p-8">
          <Badge tone="paper">Outcomes</Badge>
          <h2 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)]">
            Clear the vendor faster. Keep the exception visible. Print the proof when someone asks.
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <article className="subartifact-card">
              <div className="flex items-center gap-3">
                <ShieldCheck className="text-[var(--signal)]" size={20} />
                <p className="text-sm font-semibold text-[var(--ink-strong)]">
                  Compliance status is obvious
                </p>
              </div>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                Teams can see which vendors are compliant, which are in the watch window, and
                which should stay blocked without cross-checking multiple files.
              </p>
            </article>
            <article className="subartifact-card">
              <div className="flex items-center gap-3">
                <Store className="text-[var(--amber)]" size={20} />
                <p className="text-sm font-semibold text-[var(--ink-strong)]">
                  One tool for multiple programs
                </p>
              </div>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                The same workspace can manage a property standard, an event standard, a
                construction standard, and a lighter small-business template side by side.
              </p>
            </article>
          </div>
        </div>

        <div className="grid gap-4">
          {testimonials.map((testimonial) => (
            <article className="paper-panel p-5" key={testimonial.name}>
              <p className="text-lg leading-8 text-[var(--ink-strong)]">“{testimonial.quote}”</p>
              <p className="mt-4 text-sm font-semibold text-[var(--ink-strong)]">
                {testimonial.name}
              </p>
              <p className="mt-1 text-sm text-[var(--ink-soft)]">
                {testimonial.role} · {testimonial.company}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="paper">Pricing preview</Badge>
            <h2 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Start with the workflow. Add scale only when the portfolio needs it.
            </h2>
          </div>
          <Link className="btn-secondary" to="/pricing">
            View full pricing
          </Link>
        </div>
        <div className="mt-6 grid gap-5 xl:grid-cols-3">
          {pricingPlans.map((plan) => (
            <article className="paper-panel p-5" key={plan.id}>
              <div className="flex items-start justify-between gap-3">
                <Badge tone="paper">{plan.name}</Badge>
                {plan.badge ? <Badge tone="amber">{plan.badge}</Badge> : null}
              </div>
              <h3 className="mt-5 text-[2.7rem] leading-[1] text-[var(--ink-strong)]">
                {plan.monthlyPrice ? `$${plan.monthlyPrice}` : 'Custom'}
              </h3>
              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                {plan.monthlyPrice ? 'per month' : 'custom rollout'}
              </p>
              <p className="mt-4 text-sm leading-7 text-[var(--ink-soft)]">{plan.blurb}</p>
              <div className="mt-5 rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.76)] p-4 text-sm font-semibold text-[var(--ink-strong)]">
                {plan.limit}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <div className="dark-panel p-6 sm:p-8">
          <Badge tone="amber">FAQ</Badge>
          <h2 className="mt-4 text-[2.9rem] leading-[1.02] text-white sm:text-[3.7rem]">
            Questions that come up before a team replaces the spreadsheet.
          </h2>
          <p className="mt-4 text-sm leading-7 text-[rgba(236,244,247,0.74)]">
            Use these answers to frame the rollout with operations, finance, or site leadership
            before the product goes live.
          </p>
        </div>
        <FAQAccordion items={faqItems} />
      </section>

      <section className="dark-panel p-6 sm:p-8">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_16rem]">
          <div>
            <Badge tone="amber">Ready to use it?</Badge>
            <h2 className="mt-4 text-[3rem] leading-[1.02] text-white sm:text-[4rem]">
              Start with the checker, then move the review into the live workspace.
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[rgba(236,244,247,0.74)]">
              Open the checker to test a packet, or book a rollout review if you want the first
              requirement profiles, renewal window, and audit packet flow mapped to your business.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link className="btn-primary" to="/coi-checker">
              Open COI checker
            </Link>
            <Link className="btn-secondary" to="/contact">
              Book demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default HomePage
