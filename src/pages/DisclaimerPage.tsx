import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import { usePageMeta } from '../hooks/usePageMeta'

const disclaimerSections = [
  {
    title: 'Not legal, insurance, or broker advice',
    copy:
      'VendorCOI Tracker helps teams organize a review. It does not replace legal counsel, broker guidance, contractual review, or the professional judgment needed to clear a vendor for work.',
  },
  {
    title: 'Document checks still need source review',
    copy:
      'A green status in the workspace does not eliminate the need to confirm the source COI, endorsements, named insured, carrier details, and any contract-specific wording that matters for your business.',
  },
  {
    title: 'Operational output is only as good as the rules entered',
    copy:
      'Requirement profiles, renewal windows, and document labels are set by the team using the product. If those rules are incomplete or outdated, the resulting status can also be incomplete or outdated.',
  },
  {
    title: 'Production workflows need production controls',
    copy:
      'This build is intended as a frontend proof and operational demo. Use production-grade identity, storage, retention, and review controls before relying on the workflow in a live compliance program.',
  },
]

const DisclaimerPage = () => {
  usePageMeta(
    'Disclaimer',
    'Read the VendorCOI Tracker disclaimer and understand the boundary between workflow support and professional insurance, legal, or operational judgment.',
  )

  return (
    <div className="space-y-6 pb-10">
      <section className="hero-panel px-6 py-6 sm:px-8 sm:py-8">
        <div className="max-w-4xl">
          <Badge tone="amber">Disclaimer</Badge>
          <h1 className="mt-4 text-[3.2rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.5rem]">
            VendorCOI Tracker organizes the review. Your team still decides whether a vendor is clear.
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
            Use the workspace to structure vendor insurance review, not to outsource the decision
            that belongs with the business, broker, or counsel.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn-primary" to="/pricing">
              See plans
            </Link>
            <Link className="btn-secondary" to="/privacy">
              Privacy details
            </Link>
          </div>
        </div>
      </section>

      <section className="panel p-6 sm:p-8">
        <div className="grid gap-4">
          {disclaimerSections.map((section) => (
            <article className="subartifact-card" key={section.title}>
              <h2 className="text-[1.5rem] leading-[1.08] text-[var(--ink-strong)]">
                {section.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{section.copy}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export default DisclaimerPage
