import { ArrowRight, CalendarClock, FileWarning, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import ScannerWorkbench from '../components/ScannerWorkbench'
import { usePageMeta } from '../hooks/usePageMeta'

const demoNotes = [
  {
    title: 'What it checks',
    copy:
      'Coverage limits, effective and expiration dates, required endorsements, renewal urgency, and the overall vendor readiness status.',
    icon: <ShieldCheck size={22} />,
  },
  {
    title: 'What it returns',
    copy:
      'Compliance status, risk tier, missing items, a renewal email draft, and an audit checklist ready for the workspace.',
    icon: <FileWarning size={22} />,
  },
  {
    title: 'What happens next',
    copy:
      'Save the result into the workspace so it appears in the vendor board, inbox, risk view, and renewal queue without retyping the packet.',
    icon: <CalendarClock size={22} />,
  },
] as const

const DemoPage = () => {
  usePageMeta(
    'COI Checker',
    'Run a live vendor insurance packet through the VendorCOI Tracker checker to review coverage, dates, endorsements, risk, and renewal next steps.',
  )

  return (
    <div className="space-y-8 pb-10">
      <section className="hero-panel px-6 py-6 sm:px-8 sm:py-8">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div>
            <Badge tone="amber">COI checker</Badge>
            <h1 className="mt-4 text-[3.2rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.6rem]">
              Review one packet the way your team would review it before work starts.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Load a seeded scenario or enter your own vendor details. The checker compares the
              packet to the selected requirement profile and returns exactly what the reviewer
              needs to know next.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="btn-primary" to="/app/vendors">
                Open workspace
                <ArrowRight size={16} />
              </Link>
              <Link className="btn-secondary" to="/pricing">
                See pricing
              </Link>
            </div>
          </div>

          <aside className="space-y-3">
            {demoNotes.map((note) => (
              <article className="paper-panel p-5" key={note.title}>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--line)] bg-white text-[var(--signal)]">
                  {note.icon}
                </span>
                <p className="mt-4 text-lg font-semibold text-[var(--ink-strong)]">{note.title}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{note.copy}</p>
              </article>
            ))}
          </aside>
        </div>
      </section>

      <ScannerWorkbench />
    </div>
  )
}

export default DemoPage
