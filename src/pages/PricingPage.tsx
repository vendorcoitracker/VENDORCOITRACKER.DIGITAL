import { ArrowRight, Check, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import { pricingPlans } from '../data/mockData'
import { usePageMeta } from '../hooks/usePageMeta'
import { printPricingSnapshot } from '../utils/export'

const comparisonRows = [
  {
    feature: 'Active vendors',
    values: ['Up to 75', 'Up to 250', 'Custom'],
  },
  {
    feature: 'Requirement profiles',
    values: ['1 live profile', 'Multiple live profiles', 'Custom workflow library'],
  },
  {
    feature: 'Renewal window',
    values: ['30 days', '45 days', '60 days'],
  },
  {
    feature: 'Risk and renewal views',
    values: ['Included', 'Included', 'Included'],
  },
  {
    feature: 'Deployment model',
    values: ['Shared cloud', 'Shared cloud', 'Custom rollout'],
  },
] as const

const launchNotes = [
  {
    title: 'Start where work is already at risk',
    copy:
      'The first rollout should focus on the vendor program that already causes late approvals, blocked schedules, or audit pain.',
  },
  {
    title: 'Scale the requirement templates, not the spreadsheet',
    copy:
      'Portfolio is the right fit when the same team is managing different rules for properties, venues, or construction work.',
  },
  {
    title: 'Enterprise is about workflow fit',
    copy:
      'Choose Enterprise when procurement, security review, or custom review paths matter more than another seat or another export.',
  },
] as const

const buildSignupPath = (planId: string) =>
  `/login?mode=signup&plan=${encodeURIComponent(planId)}`

const PricingPage = () => {
  usePageMeta(
    'Pricing',
    'Compare Starter, Portfolio, and Enterprise plans for VendorCOI Tracker and choose the rollout path that fits your vendor compliance program.',
  )

  return (
    <div className="space-y-8 pb-10">
      <section className="hero-panel px-6 py-6 sm:px-8 sm:py-8">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-5">
            <Badge tone="amber">Pricing</Badge>
            <h1 className="max-w-4xl text-[3.2rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.6rem]">
              Pricing built around the size of the vendor program and the review workflow behind it.
            </h1>
            <p className="max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Starter gives one team a clean system fast. Portfolio adds more requirement
              templates and a larger renewal window. Enterprise opens the door to custom rollout
              and deployment planning.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link className="btn-primary" to="/coi-checker">
                Open COI checker
                <ArrowRight size={16} />
              </Link>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => printPricingSnapshot(pricingPlans)}
              >
                Print pricing
              </button>
            </div>
          </div>

          <aside className="paper-panel p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--line)] bg-white text-[var(--ink-strong)] shadow-[0_10px_24px_rgba(19,38,51,0.08)]">
              <ShieldCheck size={18} />
            </div>
            <p className="mt-4 text-xl font-semibold text-[var(--ink-strong)]">
              The product stays workflow-first from day one.
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
              Each plan assumes the first value comes from vendor status clarity, renewal control,
              and faster document review rather than a giant system integration project.
            </p>
            <div className="mt-5 grid gap-3">
              {launchNotes.map((note) => (
                <div className="subartifact-card" key={note.title}>
                  <p className="text-base font-semibold text-[var(--ink-strong)]">{note.title}</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{note.copy}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        {pricingPlans.map((plan) => {
          const isFeatured = plan.id === 'portfolio'
          const ctaTo = plan.id === 'enterprise' ? '/contact?plan=enterprise' : buildSignupPath(plan.id)

          return (
            <article
              className={`relative overflow-hidden rounded-[1.6rem] border p-6 shadow-[0_20px_55px_rgba(19,38,51,0.08)] ${
                isFeatured
                  ? 'border-[rgba(15,124,130,0.24)] bg-[linear-gradient(180deg,#ffffff_0%,#eef8f8_100%)]'
                  : 'border-[var(--line)] bg-white'
              }`}
              key={plan.id}
            >
              {plan.badge ? (
                <span className="absolute right-5 top-5 rounded-full bg-[rgba(15,124,130,0.12)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-strong)]">
                  {plan.badge}
                </span>
              ) : null}

              <Badge tone="paper">{plan.name}</Badge>
              <h2 className="mt-5 text-5xl text-[var(--ink-strong)]">
                {plan.monthlyPrice ? `$${plan.monthlyPrice}` : 'Custom'}
              </h2>
              <p className="mt-2 text-sm font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]">
                {plan.monthlyPrice ? 'per month' : 'contact sales'}
              </p>
              <p className="mt-4 min-h-[5rem] text-sm leading-6 text-[var(--ink-soft)]">
                {plan.blurb}
              </p>

              <div className="mt-5 rounded-[1.2rem] border border-[var(--line)] bg-[rgba(245,249,252,0.9)] p-4 text-sm font-semibold text-[var(--ink-strong)]">
                {plan.limit}
              </div>

              <ul className="mt-6 space-y-3 text-sm leading-6 text-[var(--ink-soft)]">
                {plan.features.map((feature) => (
                  <li className="flex gap-3" key={feature}>
                    <Check className="mt-1 shrink-0 text-[var(--signal)]" size={16} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link className="btn-primary mt-7 w-full" to={ctaTo}>
                {plan.cta}
                <ArrowRight size={16} />
              </Link>
            </article>
          )
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {launchNotes.map((item) => (
          <article className="panel-soft p-5" key={item.title}>
            <p className="eyebrow text-[var(--signal)]">Launch note</p>
            <h2 className="mt-3 text-[2.2rem] leading-[1.02] text-[var(--ink-strong)]">
              {item.title}
            </h2>
            <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{item.copy}</p>
          </article>
        ))}
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-[var(--line)] px-6 py-5 sm:px-8">
          <p className="eyebrow">Feature comparison</p>
          <h2 className="mt-3 text-[3.1rem] leading-[1.02] text-[var(--ink-strong)]">
            Compare the rollout paths
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--line)]">
                <th className="px-6 py-4 text-sm font-semibold text-[var(--ink-soft)]">Feature</th>
                {pricingPlans.map((plan) => (
                  <th className="px-6 py-4 text-sm font-semibold text-[var(--ink-strong)]" key={plan.id}>
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr className="border-b border-[rgba(19,38,51,0.08)]" key={row.feature}>
                  <td className="px-6 py-4 text-sm font-semibold text-[var(--ink-strong)]">
                    {row.feature}
                  </td>
                  {row.values.map((value) => (
                    <td className="px-6 py-4 text-sm text-[var(--ink-soft)]" key={`${row.feature}-${value}`}>
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="paper-panel p-6 sm:p-8">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_17rem]">
          <div>
            <Badge tone="paper">Need help choosing?</Badge>
            <h2 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)]">
              Start with the checker for proof. Use contact when the rollout itself is the real question.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[var(--ink-soft)]">
              Self-serve teams can move directly into Starter or Portfolio. Use the rollout review
              when you want help defining the first requirement profiles, the renewal cadence, or
              the audit packet that leadership expects.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link className="btn-primary" to="/coi-checker">
              Open COI checker
            </Link>
            <Link className="btn-secondary" to="/contact">
              Contact sales
            </Link>
            <Link className="btn-ghost" to="/login?mode=signin">
              Log in
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default PricingPage
