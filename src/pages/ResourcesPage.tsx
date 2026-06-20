import { ArrowRight, Copy, Download, Printer } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import FAQAccordion from '../components/FAQAccordion'
import { useAppData } from '../context/AppDataContext'
import { faqItems, resourceGuides } from '../data/mockData'
import { usePageMeta } from '../hooks/usePageMeta'
import { copyText, exportDocumentsCsv, printResourceGuide } from '../utils/export'

const libraryNotes = [
  {
    title: 'Start with the vendor class that breaks first',
    copy:
      'The best first template is the one that already causes late approvals or too many renewal chases.',
  },
  {
    title: 'Keep the requirement language plain',
    copy:
      'Reviewers move faster when coverage and endorsement rules are written in language the operations team already uses.',
  },
  {
    title: 'Treat the audit packet as part of the product',
    copy:
      'If the team cannot print the current status and explain the exceptions quickly, the workflow still is not finished.',
  },
] as const

const ResourcesPage = () => {
  usePageMeta(
    'Resources',
    'Open VendorCOI Tracker checklists, requirement guides, audit outlines, and FAQ answers for vendor insurance review workflows.',
  )

  const { documents, vendors } = useAppData()
  const [feedback, setFeedback] = useState('')

  return (
    <div className="space-y-8 pb-10">
      <section className="panel p-6 sm:p-8">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <div>
            <Badge tone="amber">Resource library</Badge>
            <h1 className="mt-4 text-[3.2rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.3rem]">
              Guides, checklists, and audit notes for teams reviewing vendor insurance every week.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Use the library when you need onboarding checklists, venue or construction
              requirement notes, or a simple outline for the packet leadership expects at review
              time.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="btn-secondary"
                type="button"
                onClick={() => {
                  exportDocumentsCsv(documents, new Map(vendors.map((vendor) => [vendor.id, vendor])))
                  setFeedback('Downloaded the current document queue as CSV.')
                }}
              >
                <Download size={16} />
                Export document CSV
              </button>
              <Link className="btn-primary" to="/coi-checker">
                Open COI checker
                <ArrowRight size={16} />
              </Link>
            </div>

            {feedback ? (
              <div className="mt-5">
                <Badge tone="amber">{feedback}</Badge>
              </div>
            ) : null}
          </div>

          <aside className="space-y-3">
            {libraryNotes.map((note) => (
              <article className="panel-soft p-4" key={note.title}>
                <p className="text-base font-semibold text-[var(--ink-strong)]">{note.title}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{note.copy}</p>
              </article>
            ))}
          </aside>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        {resourceGuides.map((guide) => (
          <article className="paper-panel p-6" key={guide.title}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge tone="paper">{guide.category}</Badge>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn-ghost"
                  type="button"
                  onClick={async () => {
                    const content = [
                      guide.title,
                      '',
                      guide.body,
                      '',
                      ...(guide.checklist ?? []),
                    ].join('\n')
                    const success = await copyText(content)
                    setFeedback(success ? `Copied "${guide.title}".` : `Could not copy "${guide.title}".`)
                  }}
                >
                  <Copy size={16} />
                  Copy
                </button>
                <button
                  className="btn-ghost"
                  type="button"
                  onClick={() => {
                    const printable = [guide.body, '', ...(guide.checklist ?? [])].join('\n')
                    printResourceGuide(guide.title, printable)
                    setFeedback(`Opened "${guide.title}" for print.`)
                  }}
                >
                  <Printer size={16} />
                  Print
                </button>
              </div>
            </div>
            <h2 className="mt-4 text-[2.6rem] leading-[1.02] text-[var(--ink-strong)]">
              {guide.title}
            </h2>
            <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{guide.description}</p>
            <div className="mt-4 rounded-[1.2rem] border border-[var(--line)] bg-[rgba(245,249,252,0.9)] p-4">
              <p className="text-sm leading-7 text-[var(--ink-soft)]">{guide.body}</p>
            </div>
            {guide.checklist ? (
              <div className="mt-4 rounded-[1.2rem] border border-[rgba(15,124,130,0.12)] bg-[rgba(15,124,130,0.06)] p-4">
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--signal)]">
                  Checklist
                </p>
                <div className="mt-3 grid gap-2">
                  {guide.checklist.map((item) => (
                    <div className="subartifact-card" key={item}>
                      <p className="text-sm leading-6 text-[var(--ink-strong)]">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <div className="dark-panel p-6 sm:p-8">
          <Badge tone="amber">Read these first</Badge>
          <h2 className="mt-4 text-[2.9rem] leading-[1.02] text-white sm:text-[3.7rem]">
            Start with the requirement profile, then move into renewals and audit proof.
          </h2>
          <p className="mt-4 text-sm leading-7 text-[rgba(236,244,247,0.74)]">
            Most teams first name the rules, then review the active vendor packets, then tighten
            the renewal and audit process around the exceptions. The library mirrors that order.
          </p>
          <div className="mt-6 grid gap-3">
            {libraryNotes.map((note) => (
              <div className="subartifact-card subartifact-card-dark" key={note.title}>
                <p className="text-lg font-semibold text-white">{note.title}</p>
                <p className="mt-2 text-sm leading-6 text-[rgba(236,244,247,0.72)]">
                  {note.copy}
                </p>
              </div>
            ))}
          </div>
        </div>

        <section className="panel p-6 sm:p-8">
          <div className="mb-6">
            <Badge tone="paper">FAQ</Badge>
            <h2 className="mt-3 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Answers for vendor review, renewals, and audit prep
            </h2>
          </div>
          <FAQAccordion items={faqItems} />
        </section>
      </section>

      <section className="paper-panel p-6 sm:p-8">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_17rem]">
          <div>
            <Badge tone="paper">Need a walkthrough?</Badge>
            <h2 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)]">
              Use the checker for proof, then book the rollout review if the workflow itself needs design.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[var(--ink-soft)]">
              The live checker proves the product quickly. Use the review when you want help with
              the first requirement profiles, the renewal cadence, or the packet you will carry
              into audit and leadership review.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link className="btn-primary" to="/coi-checker">
              Open COI checker
            </Link>
            <Link className="btn-secondary" to="/contact">
              Contact team
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default ResourcesPage
