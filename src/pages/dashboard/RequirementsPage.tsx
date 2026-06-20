import { Copy, Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/Badge'
import { useAppData } from '../../context/AppDataContext'
import type { RequirementState } from '../../types'
import { usePageMeta } from '../../hooks/usePageMeta'
import { copyText, printRequirementGuide } from '../../utils/export'
import { formatCompactCurrency } from '../../utils/formatting'

const requirementStateOptions: RequirementState[] = ['Live', 'Template', 'Draft']

const requirementTone = {
  Live: 'ready',
  Template: 'watchlist',
  Draft: 'muted',
} as const

const buildRequirementSummary = (
  name: string,
  audience: string,
  reviewWindowDays: number,
  coverageLines: string[],
  endorsementLines: string[],
) =>
  [
    `Requirement profile: ${name}`,
    `Audience: ${audience}`,
    `Review window: ${reviewWindowDays} days`,
    '',
    'Required coverage:',
    ...coverageLines.map((line) => `- ${line}`),
    '',
    'Required endorsements:',
    ...(endorsementLines.length > 0
      ? endorsementLines.map((line) => `- ${line}`)
      : ['- None']),
  ].join('\n')

const RequirementsPage = () => {
  usePageMeta(
    'Requirements',
    'Review requirement templates, update their state, and print requirement guides for different vendor programs in VendorCOI Tracker.',
  )

  const { logAction, requirementProfiles, updateRequirementState, vendors } = useAppData()
  const [feedback, setFeedback] = useState('')

  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors],
  )
  const summary = useMemo(() => {
    return {
      live: requirementProfiles.filter((profile) => profile.state === 'Live').length,
      templates: requirementProfiles.filter((profile) => profile.state === 'Template').length,
      drafts: requirementProfiles.filter((profile) => profile.state === 'Draft').length,
      linkedVendors: requirementProfiles.reduce(
        (total, profile) => total + profile.linkedVendorIds.length,
        0,
      ),
    }
  }, [requirementProfiles])

  return (
    <section className="space-y-4">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <Badge tone="amber">Requirement library</Badge>
            <h1 className="mt-4 text-[3rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3.8rem]">
              Keep every vendor class on the right insurance standard.
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
              Separate property, venue, construction, and small-business programs so the checker
              and vendor board reflect the rules that actually matter.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link className="btn-secondary" to="/coi-checker">
              Open checker
            </Link>
            <Link className="btn-ghost" to="/app/vendors">
              View vendors
            </Link>
          </div>
        </div>

        {feedback ? (
          <div className="mt-5">
            <Badge tone="amber">{feedback}</Badge>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="metric-card">
            <p className="metric-label">Live</p>
            <p className="metric-value">{summary.live}</p>
            <p className="metric-copy">Profiles ready for the checker and workspace.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Templates</p>
            <p className="metric-value">{summary.templates}</p>
            <p className="metric-copy">Reusable profiles waiting on a go-live decision.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Drafts</p>
            <p className="metric-value">{summary.drafts}</p>
            <p className="metric-copy">Profiles still being shaped for the program.</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Linked vendors</p>
            <p className="metric-value">{summary.linkedVendors}</p>
            <p className="metric-copy">Current vendors mapped to these profiles.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {requirementProfiles.map((profile) => {
          const linkedVendors = profile.linkedVendorIds
            .map((vendorId) => vendorMap.get(vendorId))
            .filter((vendor) => Boolean(vendor))

          const coverageLines = profile.requiredCoverages.map(
            (coverage) =>
              `${coverage.label} - ${formatCompactCurrency(coverage.minLimit)} minimum`,
          )
          const endorsementLines = profile.endorsements.map((endorsement) =>
            endorsement
              .replace('additionalInsured', 'Additional insured')
              .replace('waiverOfSubrogation', 'Waiver of subrogation')
              .replace('primaryNonContributory', 'Primary non-contributory')
              .replace('completedOperations', 'Completed operations'),
          )

          return (
            <article className="paper-panel p-6" key={profile.id}>
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={requirementTone[profile.state]}>{profile.state}</Badge>
                    <Badge tone="paper">{profile.audience}</Badge>
                  </div>
                  <h2 className="mt-4 text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                    {profile.name}
                  </h2>
                  <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--ink-soft)]">
                    {profile.summary}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,13rem)]">
                  <div className="metric-card">
                    <p className="metric-label">Review window</p>
                    <p className="metric-value metric-value-small">
                      {profile.reviewWindowDays} days
                    </p>
                    <p className="metric-copy">Time before expiry when renewals should start.</p>
                  </div>

                  <div className="field-shell">
                    <label className="field-label" htmlFor={`req-state-${profile.id}`}>
                      Profile state
                    </label>
                    <select
                      className="field-input"
                      id={`req-state-${profile.id}`}
                      value={profile.state}
                      onChange={(event) => {
                        const nextState = event.target.value as RequirementState
                        updateRequirementState(profile.id, nextState)
                        setFeedback(
                          `Updated ${profile.name} to ${nextState.toLowerCase()}.`,
                        )
                      }}
                    >
                      {requirementStateOptions.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
                <div className="space-y-4">
                  <div className="subartifact-card">
                    <p className="eyebrow">Required coverage</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {profile.requiredCoverages.map((coverage) => (
                        <div
                          className="rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] p-3"
                          key={coverage.inputKey}
                        >
                          <p className="text-sm font-semibold text-[var(--ink-strong)]">
                            {coverage.label}
                          </p>
                          <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                            Minimum {formatCompactCurrency(coverage.minLimit)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="subartifact-card">
                    <p className="eyebrow">Required endorsements</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {endorsementLines.length > 0 ? (
                        endorsementLines.map((endorsement) => (
                          <span className="hero-chip" key={endorsement}>
                            {endorsement}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm leading-7 text-[var(--ink-soft)]">
                          No endorsements configured.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="subartifact-card">
                    <p className="eyebrow">Linked vendors</p>
                    {linkedVendors.length === 0 ? (
                      <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
                        No vendors are attached to this profile yet.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-2">
                        {linkedVendors.slice(0, 4).map((vendor) => (
                          <div
                            className="rounded-[1rem] border border-[var(--line)] bg-[rgba(255,255,255,0.72)] px-3 py-2"
                            key={vendor!.id}
                          >
                            <p className="text-sm font-semibold text-[var(--ink-strong)]">
                              {vendor!.name}
                            </p>
                            <p className="text-xs text-[var(--ink-soft)]">
                              {vendor!.category} • {vendor!.location}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      className="btn-secondary"
                      type="button"
                      onClick={async () => {
                        const copied = await copyText(
                          buildRequirementSummary(
                            profile.name,
                            profile.audience,
                            profile.reviewWindowDays,
                            coverageLines,
                            endorsementLines,
                          ),
                        )

                        if (copied) {
                          logAction(
                            'Copied requirement guide',
                            profile.name,
                            'Copied the requirement guide to the clipboard.',
                            'requirement',
                          )
                        }

                        setFeedback(
                          copied
                            ? `Copied ${profile.name}.`
                            : `Could not copy ${profile.name}.`,
                        )
                      }}
                    >
                      <Copy size={16} />
                      Copy guide
                    </button>
                    <button
                      className="btn-ghost"
                      type="button"
                      onClick={() => {
                        printRequirementGuide(profile)
                        logAction(
                          'Printed requirement guide',
                          profile.name,
                          'Opened the requirement guide for printing.',
                          'export',
                        )
                        setFeedback(`Opened ${profile.name} for print.`)
                      }}
                    >
                      <Printer size={16} />
                      Print guide
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default RequirementsPage
