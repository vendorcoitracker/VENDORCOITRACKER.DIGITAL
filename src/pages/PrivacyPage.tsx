import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import { usePageMeta } from '../hooks/usePageMeta'

const privacySections = [
  {
    title: 'What this build stores',
    copy:
      'This frontend-only build stores local workspace data in your browser so the demo can remember vendor records, document status, requirement profiles, and local sign-in state between refreshes on the same device.',
  },
  {
    title: 'What this build does not send by default',
    copy:
      'VendorCOI Tracker does not include backend sync, live analytics, payment processing, OCR pipelines, or automatic outbound email delivery in this version. Information stays in the browser unless you explicitly export it, print it, or open your email client from a contact flow.',
  },
  {
    title: 'When information can leave your device',
    copy:
      'Information may leave the browser when you download CSV or JSON exports, print a packet, copy summaries into another tool, or use the mailto-based contact request that opens your local email app. At that point, handling of the information depends on the tools and people involved after export.',
  },
  {
    title: 'Clearing and resetting data',
    copy:
      'Use the workspace reset actions to restore sample data or start from a blank compliance workspace. Clearing your browser storage removes local sign-in and workspace records saved by this build on the current device.',
  },
]

const PrivacyPage = () => {
  usePageMeta(
    'Privacy',
    'Read how the VendorCOI Tracker demo stores local workspace information, what it does not send by default, and when data can leave the browser.',
  )

  return (
    <div className="space-y-6 pb-10">
      <section className="hero-panel px-6 py-6 sm:px-8 sm:py-8">
        <div className="max-w-4xl">
          <Badge tone="amber">Privacy</Badge>
          <h1 className="mt-4 text-[3.2rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.5rem]">
            This build keeps workspace data in your browser unless you deliberately move it.
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
            The current release is built for local proof, not a production hosted data pipeline.
            That makes the storage model simple, but you still need to treat exports and printed
            packets responsibly.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn-primary" to="/login?mode=signin">
              Open workspace
            </Link>
            <Link className="btn-secondary" to="/terms">
              Read terms
            </Link>
          </div>
        </div>
      </section>

      <section className="panel p-6 sm:p-8">
        <div className="grid gap-4">
          {privacySections.map((section) => (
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

export default PrivacyPage
