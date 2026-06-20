import { ArrowRight, Copy, RefreshCcw, Save, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from './Badge'
import { useAppData } from '../context/AppDataContext'
import {
  checkerScenarioOptions,
  coverageFieldOrder,
  endorsementFieldOrder,
} from '../data/mockData'
import type { COICheckDraft } from '../types'
import {
  blankCoverageMap,
  blankEndorsementMap,
  evaluateCOICheckDraft,
} from '../utils/compliance'
import { copyText } from '../utils/export'
import { formatCompactCurrency, formatShortDate } from '../utils/formatting'

interface ScannerWorkbenchProps {
  compact?: boolean
  initialDraft?: Partial<COICheckDraft>
}

const toneForStatus = {
  Compliant: 'ready',
  Watch: 'watchlist',
  Blocked: 'blocked',
} as const

const toneForRisk = {
  Low: 'ready',
  Moderate: 'watchlist',
  High: 'blocked',
  Critical: 'blocked',
} as const

const ScannerWorkbench = ({ compact = false, initialDraft }: ScannerWorkbenchProps) => {
  const { requirementProfiles, saveComplianceCheck } = useAppData()
  const defaultRequirementProfileId =
    requirementProfiles.find((profile) => profile.state === 'Live')?.id ??
    requirementProfiles[0]?.id ??
    ''

  const buildBaseDraft = (): COICheckDraft => ({
    vendorName: '',
    vendorType: 'Service vendor',
    requirementProfileId: defaultRequirementProfileId,
    effectiveDate: '',
    expirationDate: '',
    coverages: { ...blankCoverageMap },
    endorsements: { ...blankEndorsementMap },
    notes: '',
  })

  const [draft, setDraft] = useState<COICheckDraft>(() => ({
    ...buildBaseDraft(),
    ...initialDraft,
    coverages: {
      ...blankCoverageMap,
      ...initialDraft?.coverages,
    },
    endorsements: {
      ...blankEndorsementMap,
      ...initialDraft?.endorsements,
    },
  }))
  const [activeScenarioId, setActiveScenarioId] = useState(
    checkerScenarioOptions[0]?.id ?? '',
  )
  const [feedback, setFeedback] = useState<{
    tone: 'ready' | 'watchlist' | 'blocked'
    message: string
  } | null>(null)

  const requirementMap = useMemo(
    () => new Map(requirementProfiles.map((profile) => [profile.id, profile])),
    [requirementProfiles],
  )
  const requirement = requirementMap.get(draft.requirementProfileId) ?? null
  const result = useMemo(
    () => evaluateCOICheckDraft(draft, requirementProfiles),
    [draft, requirementProfiles],
  )

  const errors = useMemo(() => {
    const nextErrors: Array<string> = []

    if (!draft.vendorName.trim()) {
      nextErrors.push('Add the vendor name.')
    }

    if (!draft.requirementProfileId) {
      nextErrors.push('Choose a requirement profile.')
    }

    if (!draft.effectiveDate) {
      nextErrors.push('Add the COI effective date.')
    }

    if (!draft.expirationDate) {
      nextErrors.push('Add the COI expiration date.')
    }

    return nextErrors
  }, [draft])

  const loadScenario = (scenarioId: string) => {
    const scenario = checkerScenarioOptions.find((item) => item.id === scenarioId)

    if (!scenario) {
      return
    }

    setDraft({
      ...scenario.draft,
      coverages: {
        ...blankCoverageMap,
        ...scenario.draft.coverages,
      },
      endorsements: {
        ...blankEndorsementMap,
        ...scenario.draft.endorsements,
      },
    })
    setActiveScenarioId(scenario.id)
    setFeedback({
      tone: 'watchlist',
      message: `${scenario.label} loaded into the checker.`,
    })
  }

  const setCoverage = (key: keyof COICheckDraft['coverages'], value: string) => {
    const nextValue = Number(value)
    setDraft((current) => ({
      ...current,
      coverages: {
        ...current.coverages,
        [key]: Number.isFinite(nextValue) ? nextValue : 0,
      },
    }))
  }

  const setEndorsement = (
    key: keyof COICheckDraft['endorsements'],
    checked: boolean,
  ) => {
    setDraft((current) => ({
      ...current,
      endorsements: {
        ...current.endorsements,
        [key]: checked,
      },
    }))
  }

  const handleRunCheck = () => {
    if (errors.length > 0) {
      setFeedback({
        tone: 'blocked',
        message: errors.join(' '),
      })
      return
    }

    setFeedback({
      tone: toneForStatus[result.complianceStatus],
      message: `${result.complianceStatus} status returned with ${result.riskTier.toLowerCase()} risk.`,
    })
  }

  const handleSave = () => {
    if (errors.length > 0) {
      setFeedback({
        tone: 'blocked',
        message: errors.join(' '),
      })
      return
    }

    const saved = saveComplianceCheck(draft)
    setFeedback({
      tone: toneForStatus[saved.result.complianceStatus],
      message: `${saved.vendor.name} saved to the workspace with ${saved.vendor.complianceStatus.toLowerCase()} status.`,
    })
  }

  const handleReset = () => {
    setDraft(buildBaseDraft())
    setFeedback({
      tone: 'watchlist',
      message: 'Checker reset to a blank vendor packet.',
    })
  }

  if (compact) {
    const compactFindings = result.missingItems.length > 0 ? result.missingItems : result.metItems

    return (
      <section className="panel-soft p-5 sm:p-6">
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <Badge tone="amber">Live checker</Badge>

            <div className="flex flex-wrap gap-2">
              <Badge tone={toneForStatus[result.complianceStatus]}>
                {result.complianceStatus}
              </Badge>
              <Badge tone={toneForRisk[result.riskTier]}>{result.riskTier} risk</Badge>
            </div>
          </div>

          <p className="text-sm leading-7 text-[var(--ink-soft)]">
            Switch a seeded packet and confirm the status before opening the full checker.
          </p>

          <div className="rounded-[1.2rem] border border-[var(--line)] bg-[rgba(255,255,255,0.78)] p-4">
            <div className="field-shell">
              <label className="field-label" htmlFor="compact-scenario">
                Demo scenario
              </label>
              <select
                className="field-input"
                id="compact-scenario"
                value={activeScenarioId}
                onChange={(event) => loadScenario(event.target.value)}
              >
                {checkerScenarioOptions.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.label}
                  </option>
                ))}
              </select>
            </div>

            {feedback ? (
              <div className="mt-4">
                <Badge tone={feedback.tone}>{feedback.message}</Badge>
              </div>
            ) : null}

            <div className="mt-4">
              <h2 className="text-[1.45rem] leading-[1.08] text-[var(--ink-strong)]">
                {draft.vendorName || 'New vendor review'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                {draft.vendorType} • {requirement?.name ?? 'Requirement profile pending'}
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">{result.summary}</p>
            </div>

            <div className="mt-4 grid gap-2 text-sm leading-6 text-[var(--ink-soft)]">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1rem] border border-[var(--line)] bg-white px-3 py-2">
                <span className="font-semibold text-[var(--ink-strong)]">Expiry</span>
                <span>{result.expiryState}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1rem] border border-[var(--line)] bg-white px-3 py-2">
                <span className="font-semibold text-[var(--ink-strong)]">Document</span>
                <span>{result.documentStatus}</span>
              </div>
            </div>

            {compactFindings.length > 0 ? (
              <ul className="mt-4 space-y-2 pl-5 text-sm leading-7 text-[var(--ink-soft)]">
                {compactFindings.slice(0, 2).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-3">
            <button className="btn-primary" type="button" onClick={handleSave}>
              <Save size={16} />
              Save to workspace
            </button>
            <Link className="btn-secondary" to="/coi-checker">
              Open full checker
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const containerClassName = compact ? 'panel-soft p-5 sm:p-6' : 'panel p-5 sm:p-6'

  return (
    <section className={containerClassName}>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="space-y-3">
          <Badge tone="amber">{compact ? 'Live checker' : 'COI checker'}</Badge>
          <h2 className="text-[2.5rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[3rem]">
            {compact
              ? 'Try the packet against a real requirement profile.'
              : 'Review coverage, dates, and endorsements before the vendor is cleared.'}
          </h2>
          <p className="max-w-3xl text-sm leading-7 text-[var(--ink-soft)]">
            The checker compares the packet against your requirement profile, then returns vendor
            status, expiry urgency, missing items, and a renewal draft you can save into the
            workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {checkerScenarioOptions.map((scenario) => (
            <button
              className="btn-ghost"
              key={scenario.id}
              type="button"
              onClick={() => loadScenario(scenario.id)}
            >
              {scenario.label}
            </button>
          ))}
        </div>
      </div>

      {feedback ? (
        <div className="mt-5">
          <Badge tone={feedback.tone}>{feedback.message}</Badge>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="field-shell">
              <label className="field-label" htmlFor="vendor-name">
                Vendor name
              </label>
              <input
                className="field-input"
                id="vendor-name"
                placeholder="Sunset Janitorial Services"
                type="text"
                value={draft.vendorName}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, vendorName: event.target.value }))
                }
              />
            </div>
            <div className="field-shell">
              <label className="field-label" htmlFor="vendor-type">
                Vendor type
              </label>
              <input
                className="field-input"
                id="vendor-type"
                placeholder="Janitorial"
                type="text"
                value={draft.vendorType}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, vendorType: event.target.value }))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem_12rem]">
            <div className="field-shell">
              <label className="field-label" htmlFor="requirement-profile">
                Requirement profile
              </label>
              <select
                className="field-input"
                id="requirement-profile"
                value={draft.requirementProfileId}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    requirementProfileId: event.target.value,
                  }))
                }
              >
                {requirementProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name}
                  </option>
                ))}
              </select>
              {requirement ? (
                <p className="field-helper">{requirement.summary}</p>
              ) : null}
            </div>
            <div className="field-shell">
              <label className="field-label" htmlFor="effective-date">
                Effective date
              </label>
              <input
                className="field-input"
                id="effective-date"
                type="date"
                value={draft.effectiveDate.slice(0, 10)}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, effectiveDate: event.target.value }))
                }
              />
            </div>
            <div className="field-shell">
              <label className="field-label" htmlFor="expiration-date">
                Expiration date
              </label>
              <input
                className="field-input"
                id="expiration-date"
                type="date"
                value={draft.expirationDate.slice(0, 10)}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, expirationDate: event.target.value }))
                }
              />
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="text-[var(--signal)]" size={18} />
              <p className="text-base font-semibold text-[var(--ink-strong)]">Coverage limits</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {coverageFieldOrder.map((field) => (
                <div className="field-shell" key={field.key}>
                  <label className="field-label" htmlFor={`coverage-${field.key}`}>
                    {field.label}
                  </label>
                  <input
                    className="field-input"
                    id={`coverage-${field.key}`}
                    min="0"
                    step="50000"
                    type="number"
                    value={draft.coverages[field.key]}
                    onChange={(event) => setCoverage(field.key, event.target.value)}
                  />
                  <p className="field-helper">{field.helper}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-base font-semibold text-[var(--ink-strong)]">
              Endorsements on file
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {endorsementFieldOrder.map((endorsement) => (
                <label
                  className="flex items-start gap-3 rounded-[1rem] border border-[var(--line)] bg-white px-4 py-3"
                  htmlFor={`endorsement-${endorsement.key}`}
                  key={endorsement.key}
                >
                  <input
                    checked={draft.endorsements[endorsement.key]}
                    id={`endorsement-${endorsement.key}`}
                    type="checkbox"
                    onChange={(event) =>
                      setEndorsement(endorsement.key, event.target.checked)
                    }
                  />
                  <span className="text-sm font-medium leading-6 text-[var(--ink-strong)]">
                    {endorsement.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="field-shell">
            <label className="field-label" htmlFor="checker-notes">
              Review notes
            </label>
            <textarea
              className="field-input"
              id="checker-notes"
              placeholder="Optional notes for the packet review or renewal follow-up."
              value={draft.notes}
              onChange={(event) =>
                setDraft((current) => ({ ...current, notes: event.target.value }))
              }
            />
          </div>
        </div>

        <aside className="space-y-4">
          <div className="dark-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow text-[rgba(236,244,247,0.64)]">Checker result</p>
                <h3 className="mt-3 text-[2.2rem] leading-[1.04] text-white">
                  {result.summary}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone={toneForStatus[result.complianceStatus]}>
                  {result.complianceStatus}
                </Badge>
                <Badge tone={toneForRisk[result.riskTier]}>{result.riskTier} risk</Badge>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="subartifact-card subartifact-card-dark">
                <p className="eyebrow text-[rgba(236,244,247,0.64)]">Expiry status</p>
                <p className="mt-2 text-lg font-semibold text-white">{result.expiryState}</p>
                {draft.expirationDate ? (
                  <p className="mt-2 text-sm text-[rgba(236,244,247,0.7)]">
                    {formatShortDate(draft.expirationDate)}
                  </p>
                ) : null}
              </div>
              <div className="subartifact-card subartifact-card-dark">
                <p className="eyebrow text-[rgba(236,244,247,0.64)]">Document status</p>
                <p className="mt-2 text-lg font-semibold text-white">{result.documentStatus}</p>
                <p className="mt-2 text-sm text-[rgba(236,244,247,0.7)]">
                  Requirement window: {requirement?.reviewWindowDays ?? 30} days
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn-primary" type="button" onClick={handleRunCheck}>
                Run COI check
              </button>
              <button className="btn-secondary" type="button" onClick={handleSave}>
                <Save size={16} />
                Save to workspace
              </button>
              <button
                className="btn-ghost"
                type="button"
                onClick={async () => {
                  const copied = await copyText(
                    `${result.renewalSubject}\n\n${result.renewalBody}`,
                  )
                  setFeedback({
                    tone: copied ? 'ready' : 'blocked',
                    message: copied
                      ? 'Renewal email copied to the clipboard.'
                      : 'Could not copy the renewal email.',
                  })
                }}
              >
                <Copy size={16} />
                Copy renewal email
              </button>
              <button className="btn-ghost" type="button" onClick={handleReset}>
                <RefreshCcw size={16} />
                Reset
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <div className="paper-panel p-5">
              <p className="eyebrow text-[var(--signal)]">Missing items</p>
              <div className="mt-3 grid gap-2">
                {result.missingItems.length > 0 ? (
                  result.missingItems.map((item) => (
                    <div className="subartifact-card" key={item}>
                      <p className="text-sm leading-6 text-[var(--ink-strong)]">{item}</p>
                    </div>
                  ))
                ) : (
                  <div className="subartifact-card">
                    <p className="text-sm leading-6 text-[var(--ink-soft)]">
                      No blocking items returned for this packet.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="paper-panel p-5">
              <p className="eyebrow text-[var(--signal)]">What passed</p>
              <div className="mt-3 grid gap-2">
                {result.metItems.length > 0 ? (
                  result.metItems.map((item) => (
                    <div className="subartifact-card" key={item}>
                      <p className="text-sm leading-6 text-[var(--ink-strong)]">{item}</p>
                    </div>
                  ))
                ) : (
                  <div className="subartifact-card">
                    <p className="text-sm leading-6 text-[var(--ink-soft)]">
                      Coverage details will appear here once the packet is evaluated.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="paper-panel p-5">
            <p className="eyebrow text-[var(--signal)]">Coverage review</p>
            <div className="mt-3 grid gap-2">
              {result.coverageResults
                .filter((coverage) => coverage.status !== 'Not required')
                .map((coverage) => (
                  <div className="subartifact-card" key={coverage.inputKey}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-[var(--ink-strong)]">
                        {coverage.label}
                      </p>
                      <Badge tone={coverage.status === 'Met' ? 'ready' : 'blocked'}>
                        {coverage.status}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                      {coverage.providedLimit > 0
                        ? `${formatCompactCurrency(coverage.providedLimit)} provided`
                        : 'No limit provided'}
                      {' · '}
                      {formatCompactCurrency(coverage.requiredLimit)} required
                    </p>
                  </div>
                ))}
            </div>
          </div>

          <div className="paper-panel p-5">
            <p className="eyebrow text-[var(--signal)]">Audit checklist</p>
            <div className="mt-3 grid gap-2">
              {result.auditChecklist.map((item) => (
                <div className="subartifact-card" key={item}>
                  <p className="text-sm leading-6 text-[var(--ink-strong)]">{item}</p>
                </div>
              ))}
            </div>
          </div>

          {!compact ? (
            <div className="flex flex-wrap gap-3">
              <Link className="btn-primary" to="/app/vendors">
                Open workspace
                <ArrowRight size={16} />
              </Link>
              <Link className="btn-secondary" to="/pricing">
                View pricing
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Link className="btn-secondary" to="/coi-checker">
                Open the full checker
              </Link>
              <Link className="btn-ghost" to="/app/vendors">
                Open workspace
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}

export default ScannerWorkbench
