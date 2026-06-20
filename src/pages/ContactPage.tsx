import { ArrowRight, Mail, ShieldCheck, Store } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import {
  activeVendorCountOptions,
  painPointOptions,
  portfolioSizeOptions,
  pricingPlans,
  salesEmail,
  teamSizeOptions,
  timelineOptions,
} from '../data/mockData'
import { usePageMeta } from '../hooks/usePageMeta'
import { copyText } from '../utils/export'

const contactFacts = [
  {
    title: 'Best for',
    copy:
      'Property groups, venues, construction offices, and smaller ops teams that need a better vendor insurance workflow.',
    icon: <ShieldCheck size={20} />,
  },
  {
    title: 'What to bring',
    copy:
      'Share the rough vendor count, current portfolio size, and the place where approvals or renewals keep slipping.',
    icon: <Store size={20} />,
  },
  {
    title: 'Outcome',
    copy:
      'The rollout review should end with the first requirement profiles, the renewal window, and the workspace shape to build first.',
    icon: <Mail size={20} />,
  },
] as const

const ContactPage = () => {
  usePageMeta(
    'Contact',
    'Book a VendorCOI Tracker rollout review and share your portfolio size, vendor count, team size, and the main insurance review pain point.',
  )

  const [searchParams] = useSearchParams()
  const selectedPlanId = searchParams.get('plan')
  const selectedPlan = pricingPlans.find((plan) => plan.id === selectedPlanId) ?? null

  const [values, setValues] = useState({
    name: '',
    email: '',
    company: '',
    portfolioSize: portfolioSizeOptions[2],
    activeVendorCount: activeVendorCountOptions[2],
    teamSize: teamSizeOptions[1],
    primaryPainPoint: painPointOptions[0],
    timeline: timelineOptions[0],
    message: '',
  })
  const [feedback, setFeedback] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!values.name || !values.email || !values.company) {
      setFeedback('Add your name, work email, and company before sending the request.')
      return
    }

    const subject = encodeURIComponent(
      `${selectedPlan?.name ?? 'Rollout review'} request - ${values.company}`,
    )
    const body = encodeURIComponent(
      [
        `Name: ${values.name}`,
        `Email: ${values.email}`,
        `Company: ${values.company}`,
        `Portfolio size: ${values.portfolioSize}`,
        `Active vendor count: ${values.activeVendorCount}`,
        `Team size: ${values.teamSize}`,
        `Primary pain point: ${values.primaryPainPoint}`,
        `Timeline: ${values.timeline}`,
        `Interested plan: ${selectedPlan?.name ?? 'Not specified'}`,
        '',
        values.message || 'No additional notes provided.',
      ].join('\n'),
    )

    window.location.href = `mailto:${salesEmail}?subject=${subject}&body=${body}`
    setFeedback(`Opened your email app with a drafted request to ${salesEmail}.`)
  }

  return (
    <div className="space-y-6 pb-10">
      <section className="hero-panel px-6 py-6 sm:px-8 sm:py-8">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <Badge tone="amber">Rollout review</Badge>
            <h1 className="mt-4 max-w-4xl text-[3.2rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.5rem]">
              Book the review that turns vendor insurance cleanup into a real operating workflow.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Share the vendor count, the portfolio size, and the part of the current process that
              breaks first. That is enough to scope a serious first rollout.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="btn-primary" to="/coi-checker">
                Open COI checker
                <ArrowRight size={16} />
              </Link>
              <button
                className="btn-secondary"
                type="button"
                onClick={async () => {
                  const copied = await copyText(salesEmail)
                  setFeedback(
                    copied ? `Copied ${salesEmail}.` : 'Could not copy the rollout email.',
                  )
                }}
              >
                Copy rollout email
              </button>
            </div>
          </div>

          <aside className="space-y-3">
            {contactFacts.map((fact) => (
              <article className="paper-panel p-5" key={fact.title}>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--line)] bg-white text-[var(--signal)]">
                  {fact.icon}
                </span>
                <p className="mt-4 text-lg font-semibold text-[var(--ink-strong)]">{fact.title}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{fact.copy}</p>
              </article>
            ))}
          </aside>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="panel p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            {contactFacts.slice(0, 2).map((fact) => (
              <article className="subartifact-card" key={fact.title}>
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  {fact.title}
                </p>
                <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{fact.copy}</p>
              </article>
            ))}
          </div>

          <div className="mt-4 subartifact-card">
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Rollout email
            </p>
            <a
              className="mt-3 inline-flex text-lg font-semibold text-[var(--signal)] transition-colors hover:text-[var(--ink-strong)]"
              href={`mailto:${salesEmail}`}
            >
              {salesEmail}
            </a>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-soft)]">
              Use the form when you want the vendor count, timeline, and pain point carried into
              the request. Use email when you already know the people who need to be in the thread.
            </p>
            <a className="btn-secondary mt-4" href={`mailto:${salesEmail}`}>
              Email the team
            </a>
          </div>

          <div className="mt-6 dark-panel p-5">
            <Badge tone="amber">What a strong first rollout looks like</Badge>
            <h2 className="mt-4 text-[2.5rem] leading-[1.02] text-white">
              One clean requirement library, one vendor board, and one renewal flow your team will actually use.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[rgba(236,244,247,0.74)]">
              The first goal is not to automate every exception. It is to make the current
              insurance review legible, reliable, and printable so the team can trust it quickly.
            </p>
            {selectedPlan ? (
              <div className="mt-4 rounded-[1.2rem] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.08)] p-4">
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[rgba(236,244,247,0.72)]">
                  Selected plan
                </p>
                <p className="mt-2 text-xl font-semibold text-white">{selectedPlan.name}</p>
                <p className="mt-2 text-sm leading-6 text-[rgba(236,244,247,0.72)]">
                  {selectedPlan.limit}
                </p>
              </div>
            ) : null}
          </div>
        </section>

        <section className="paper-panel p-6 sm:p-8">
          <div className="mb-5 rounded-[1.2rem] border border-[var(--line)] bg-[rgba(255,255,255,0.8)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-soft)]">
              Before you submit
            </p>
            <p className="mt-2 text-base font-semibold leading-7 text-[var(--ink-strong)]">
              Share the portfolio size, active vendor count, and the first pain point worth fixing.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-name">
                  Name
                </label>
                <input
                  className="field-input"
                  id="contact-name"
                  placeholder="Rina Patel"
                  type="text"
                  value={values.name}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </div>
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-email">
                  Work email
                </label>
                <input
                  className="field-input"
                  id="contact-email"
                  placeholder="rina@company.com"
                  type="email"
                  value={values.email}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-company">
                  Company
                </label>
                <input
                  className="field-input"
                  id="contact-company"
                  placeholder="Northline Operations Group"
                  type="text"
                  value={values.company}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, company: event.target.value }))
                  }
                />
              </div>
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-portfolio">
                  Portfolio size
                </label>
                <select
                  className="field-input"
                  id="contact-portfolio"
                  value={values.portfolioSize}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      portfolioSize: event.target.value,
                    }))
                  }
                >
                  {portfolioSizeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-vendors">
                  Active vendor count
                </label>
                <select
                  className="field-input"
                  id="contact-vendors"
                  value={values.activeVendorCount}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      activeVendorCount: event.target.value,
                    }))
                  }
                >
                  {activeVendorCountOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-team">
                  Team size
                </label>
                <select
                  className="field-input"
                  id="contact-team"
                  value={values.teamSize}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, teamSize: event.target.value }))
                  }
                >
                  {teamSizeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-pain">
                  Primary pain point
                </label>
                <select
                  className="field-input"
                  id="contact-pain"
                  value={values.primaryPainPoint}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      primaryPainPoint: event.target.value,
                    }))
                  }
                >
                  {painPointOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-shell">
                <label className="field-label" htmlFor="contact-timeline">
                  Timeline
                </label>
                <select
                  className="field-input"
                  id="contact-timeline"
                  value={values.timeline}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, timeline: event.target.value }))
                  }
                >
                  {timelineOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-shell">
              <label className="field-label" htmlFor="contact-message">
                Notes
              </label>
              <textarea
                className="field-input"
                id="contact-message"
                placeholder="Describe the vendor program, the current review flow, or what leadership expects from the audit packet."
                value={values.message}
                onChange={(event) =>
                  setValues((current) => ({ ...current, message: event.target.value }))
                }
              />
            </div>

            <button className="btn-primary w-full sm:w-auto" type="submit">
              Send rollout request
            </button>
          </form>

          {feedback ? (
            <div className="mt-5">
              <Badge tone="amber">{feedback}</Badge>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}

export default ContactPage
