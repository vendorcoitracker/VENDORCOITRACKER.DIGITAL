import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import { usePageMeta } from '../hooks/usePageMeta'

const termsSections = [
  {
    title: 'Product scope',
    copy:
      'VendorCOI Tracker is a vendor insurance compliance workspace. It helps teams organize requirement profiles, review certificates of insurance, track renewals, and print or export packets for internal review.',
  },
  {
    title: 'Demo limitations',
    copy:
      'This v1 build is frontend-only. It does not provide live OCR, backend document storage, outbound email delivery, payment processing, or production identity management. Pricing pages and contact flows are presentation-first unless a separate written agreement says otherwise.',
  },
  {
    title: 'Accounts and workspace use',
    copy:
      'Workspace sign-in in this build uses local browser storage. You are responsible for the people who use the workspace on your device and for how exported files, printed packets, or copied summaries are handled after they leave the app.',
  },
  {
    title: 'Operational judgment',
    copy:
      'VendorCOI Tracker helps businesses verify vendor insurance before work starts. It shows which vendors are covered, which certificates are expiring, what coverage is missing, and which vendors need attention first. Final approval, exception handling, contract interpretation, and site-access decisions stay with your organization.',
  },
  {
    title: 'Acceptable use',
    copy:
      'Use the product for lawful business operations. Do not upload or enter information you do not have the right to review, share, print, or export. Do not rely on this build as the sole record for legal, insurance, or emergency decision-making.',
  },
]

const TermsPage = () => {
  usePageMeta(
    'Terms',
    'Read the VendorCOI Tracker terms for the frontend-only compliance workspace, including product scope, demo limitations, and user responsibilities.',
  )

  return (
    <div className="space-y-6 pb-10">
      <section className="hero-panel px-6 py-6 sm:px-8 sm:py-8">
        <div className="max-w-4xl">
          <Badge tone="amber">Terms</Badge>
          <h1 className="mt-4 text-[3.2rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.5rem]">
            Use VendorCOI Tracker as an operations tool, not a substitute for professional review.
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
            These terms explain what this build is for, what it does not do, and where your team
            still owns the real-world decision.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn-primary" to="/contact">
              Book rollout review
              <ArrowRight size={16} />
            </Link>
            <Link className="btn-secondary" to="/disclaimer">
              Read disclaimer
            </Link>
          </div>
        </div>
      </section>

      <section className="panel p-6 sm:p-8">
        <div className="grid gap-4">
          {termsSections.map((section) => (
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

export default TermsPage
