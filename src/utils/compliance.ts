import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns'
import type {
  COICheckDraft,
  COICheckResult,
  ComplianceStatus,
  CoverageInputKey,
  CoverageInputMap,
  CoverageType,
  DocumentStatus,
  EndorsementKey,
  EndorsementMap,
  RequirementProfile,
  RiskTier,
} from '../types'

const riskScale: RiskTier[] = ['Low', 'Moderate', 'High', 'Critical']

const statusScale: ComplianceStatus[] = ['Compliant', 'Watch', 'Blocked']

const compactMoney = (value: number) => {
  if (value >= 1_000_000) {
    const amount = value / 1_000_000
    return `$${Number.isInteger(amount) ? amount : amount.toFixed(1)}M`
  }

  if (value >= 1_000) {
    const amount = value / 1_000
    return `$${Number.isInteger(amount) ? amount : amount.toFixed(1)}k`
  }

  return `$${value}`
}

const formatExpiryState = (daysToExpiry: number | null, expirationDate: Date) => {
  if (daysToExpiry === null) {
    return 'Needs corrected dates'
  }

  if (daysToExpiry < 0) {
    return `Expired ${Math.abs(daysToExpiry)} days ago`
  }

  if (daysToExpiry === 0) {
    return 'Expires today'
  }

  if (daysToExpiry <= 30) {
    return `Expires in ${daysToExpiry} days`
  }

  return `Valid through ${format(expirationDate, 'MMM d, yyyy')}`
}

const inferDocumentStatus = (
  hasDateIssue: boolean,
  hasCoverageGap: boolean,
  hasEndorsementGap: boolean,
  daysToExpiry: number | null,
  reviewWindowDays: number,
): DocumentStatus => {
  if (hasDateIssue) {
    return 'Missing'
  }

  if (daysToExpiry !== null && daysToExpiry < 0) {
    return 'Expired'
  }

  if (hasEndorsementGap) {
    return 'Needs endorsement'
  }

  if (hasCoverageGap) {
    return 'Missing'
  }

  if (daysToExpiry !== null && daysToExpiry <= reviewWindowDays) {
    return 'Expiring soon'
  }

  return 'Verified'
}

export const coverageCatalog: Array<{
  key: CoverageInputKey
  label: string
  type: CoverageType
}> = [
  {
    key: 'generalLiability',
    label: 'General liability',
    type: 'General liability',
  },
  {
    key: 'workersComp',
    label: 'Workers compensation',
    type: 'Workers compensation',
  },
  {
    key: 'commercialAuto',
    label: 'Commercial auto',
    type: 'Commercial auto',
  },
  {
    key: 'umbrella',
    label: 'Umbrella',
    type: 'Umbrella',
  },
  {
    key: 'professionalLiability',
    label: 'Professional liability',
    type: 'Professional liability',
  },
  {
    key: 'liquorLiability',
    label: 'Liquor liability',
    type: 'Liquor liability',
  },
] as const

export const endorsementCatalog: Array<{ key: EndorsementKey; label: string }> = [
  { key: 'additionalInsured', label: 'Additional insured' },
  { key: 'waiverOfSubrogation', label: 'Waiver of subrogation' },
  { key: 'primaryNonContributory', label: 'Primary non-contributory' },
  { key: 'completedOperations', label: 'Completed operations' },
] as const

export const blankCoverageMap: CoverageInputMap = {
  generalLiability: 0,
  workersComp: 0,
  commercialAuto: 0,
  umbrella: 0,
  professionalLiability: 0,
  liquorLiability: 0,
}

export const blankEndorsementMap: EndorsementMap = {
  additionalInsured: false,
  waiverOfSubrogation: false,
  primaryNonContributory: false,
  completedOperations: false,
}

export const statusRank = (status: ComplianceStatus) => statusScale.indexOf(status)

export const riskRank = (risk: RiskTier) => riskScale.indexOf(risk)

export const getDaysToExpiry = (value: string) => {
  const parsed = parseISO(value)
  return isValid(parsed) ? differenceInCalendarDays(parsed, new Date()) : null
}

export const buildRecommendedNextAction = (result: COICheckResult) => {
  if (result.complianceStatus === 'Compliant') {
    return 'Keep the vendor approved and review again before the renewal window opens.'
  }

  if (result.daysToExpiry !== null && result.daysToExpiry < 0) {
    return 'Hold work until a renewed COI and all required endorsements are uploaded.'
  }

  if (result.missingItems.some((item) => item.toLowerCase().includes('endorsement'))) {
    return 'Request the missing endorsement and keep the vendor in review until the broker updates the packet.'
  }

  if (result.missingItems.some((item) => item.toLowerCase().includes('liability'))) {
    return 'Request corrected limits before work starts and document the exception path if work cannot wait.'
  }

  return 'Send the renewal reminder now and follow up before the next scheduled job.'
}

export const evaluateCOICheckDraft = (
  draft: COICheckDraft,
  requirementProfiles: RequirementProfile[],
): COICheckResult => {
  const profile =
    requirementProfiles.find((item) => item.id === draft.requirementProfileId) ?? null
  const vendorName = draft.vendorName.trim() || 'This vendor'

  if (!profile) {
    return {
      complianceStatus: 'Blocked',
      riskTier: 'High',
      expiryState: 'Requirement profile missing',
      documentStatus: 'Missing',
      daysToExpiry: null,
      coverageResults: [],
      endorsementResults: [],
      missingItems: ['Requirement profile is missing'],
      metItems: [],
      summary:
        'VendorCOI Tracker could not evaluate this packet because no requirement profile was selected.',
      renewalSubject: `${vendorName} COI packet needs a requirement profile`,
      renewalBody:
        `Hi,\n\nWe reviewed ${vendorName}, but the requirement profile is missing. ` +
        'Please confirm the correct compliance template before work is scheduled.\n\nThanks,',
      auditChecklist: [
        'Confirm the correct requirement profile before review.',
        'Verify the vendor legal name and service category.',
        'Re-run the COI check after the profile is assigned.',
      ],
    }
  }

  const effectiveDate = parseISO(draft.effectiveDate)
  const expirationDate = parseISO(draft.expirationDate)
  const effectiveValid = isValid(effectiveDate)
  const expirationValid = isValid(expirationDate)
  const invalidDateOrder =
    effectiveValid && expirationValid && effectiveDate.getTime() > expirationDate.getTime()
  const daysToExpiry =
    expirationValid && !invalidDateOrder
      ? differenceInCalendarDays(expirationDate, new Date())
      : null

  const requiredCoverageMap = new Map(
    profile.requiredCoverages.map((coverage) => [coverage.inputKey, coverage]),
  )

  const coverageResults = coverageCatalog.map((coverage) => {
    const requirement = requiredCoverageMap.get(coverage.key)
    const providedLimit = draft.coverages[coverage.key] ?? 0

    if (!requirement || !requirement.required) {
      return {
        inputKey: coverage.key,
        type: coverage.type,
        label: coverage.label,
        requiredLimit: requirement?.minLimit ?? 0,
        providedLimit,
        status: 'Not required' as const,
      }
    }

    if (providedLimit <= 0) {
      return {
        inputKey: coverage.key,
        type: coverage.type,
        label: coverage.label,
        requiredLimit: requirement.minLimit,
        providedLimit,
        status: 'Missing' as const,
      }
    }

    if (providedLimit < requirement.minLimit) {
      return {
        inputKey: coverage.key,
        type: coverage.type,
        label: coverage.label,
        requiredLimit: requirement.minLimit,
        providedLimit,
        status: 'Below required' as const,
        note: `Short by ${compactMoney(requirement.minLimit - providedLimit)}`,
      }
    }

    return {
      inputKey: coverage.key,
      type: coverage.type,
      label: coverage.label,
      requiredLimit: requirement.minLimit,
      providedLimit,
      status: 'Met' as const,
    }
  })

  const endorsementResults = endorsementCatalog.map((endorsement) => {
    const required = profile.endorsements.includes(endorsement.key)
    const met = required ? Boolean(draft.endorsements[endorsement.key]) : true

    return {
      key: endorsement.key,
      label: endorsement.label,
      required,
      met,
    }
  })

  const missingItems: string[] = []
  const metItems: string[] = []

  if (!effectiveValid) {
    missingItems.push('Effective date is missing or invalid')
  }

  if (!expirationValid) {
    missingItems.push('Expiration date is missing or invalid')
  }

  if (invalidDateOrder) {
    missingItems.push('Effective date is after the expiration date')
  }

  coverageResults.forEach((coverage) => {
    if (coverage.status === 'Met') {
      metItems.push(`${coverage.label} meets ${compactMoney(coverage.requiredLimit)}`)
      return
    }

    if (coverage.status === 'Missing') {
      missingItems.push(`${coverage.label} is missing`)
      return
    }

    if (coverage.status === 'Below required') {
      missingItems.push(
        `${coverage.label} is below the required ${compactMoney(coverage.requiredLimit)}`,
      )
    }
  })

  endorsementResults.forEach((endorsement) => {
    if (!endorsement.required) {
      return
    }

    if (endorsement.met) {
      metItems.push(`${endorsement.label} endorsement is on file`)
      return
    }

    missingItems.push(`${endorsement.label} endorsement is missing`)
  })

  if (daysToExpiry !== null && daysToExpiry < 0) {
    missingItems.push(`COI expired ${Math.abs(daysToExpiry)} days ago`)
  }

  const hasCoverageGap = coverageResults.some(
    (coverage) => coverage.status === 'Missing' || coverage.status === 'Below required',
  )
  const hasEndorsementGap = endorsementResults.some(
    (endorsement) => endorsement.required && !endorsement.met,
  )
  const hasDateIssue = !effectiveValid || !expirationValid || invalidDateOrder

  const complianceStatus: ComplianceStatus =
    hasDateIssue || hasCoverageGap || hasEndorsementGap || (daysToExpiry !== null && daysToExpiry < 0)
      ? 'Blocked'
      : daysToExpiry !== null && daysToExpiry <= profile.reviewWindowDays
        ? 'Watch'
        : 'Compliant'

  const riskTier: RiskTier =
    (daysToExpiry !== null && daysToExpiry < 0 && missingItems.length >= 3) ||
    missingItems.length >= 4
      ? 'Critical'
      : complianceStatus === 'Blocked' || missingItems.length >= 2
        ? 'High'
        : complianceStatus === 'Watch' || missingItems.length === 1
          ? 'Moderate'
          : 'Low'

  const documentStatus = inferDocumentStatus(
    hasDateIssue,
    hasCoverageGap,
    hasEndorsementGap,
    daysToExpiry,
    profile.reviewWindowDays,
  )

  const summary =
    complianceStatus === 'Compliant'
      ? `${vendorName} is clear for ${profile.name}. All required coverage and endorsements are on file.`
      : complianceStatus === 'Watch'
        ? `${vendorName} is still approved today, but the COI enters the renewal window for ${profile.name}.`
        : `${vendorName} is not clear for work under ${profile.name} until the missing insurance items are corrected.`

  const renewalSubject =
    complianceStatus === 'Compliant'
      ? `${vendorName} COI reviewed and approved`
      : `${vendorName} COI update needed before the next assignment`

  const renewalBody = [
    'Hi,',
    '',
    `We reviewed the COI packet for ${vendorName} against the ${profile.name} requirements.`,
    complianceStatus === 'Compliant'
      ? 'Everything required for this profile is on file.'
      : `We still need the following before the vendor can be cleared: ${missingItems.join('; ')}.`,
    '',
    daysToExpiry === null
      ? 'Please send corrected effective and expiration dates with the revised packet.'
      : daysToExpiry < 0
        ? 'The current COI has already expired. Please send the renewed certificate and endorsements.'
        : `The current certificate review window closes in ${Math.max(daysToExpiry, 0)} days.`,
    '',
    'Thanks,',
    'VendorCOI Tracker',
  ].join('\n')

  const auditChecklist = [
    `Confirm ${vendorName} is mapped to ${profile.name}.`,
    'Verify the vendor legal name matches the named insured on the COI.',
    'Check every required coverage limit and confirm carrier details are legible.',
    'Confirm all required endorsements are attached or referenced correctly.',
    'Save the review outcome and schedule the next renewal reminder before closing the task.',
  ]

  return {
    complianceStatus,
    riskTier,
    expiryState: formatExpiryState(daysToExpiry, expirationDate),
    documentStatus,
    daysToExpiry,
    coverageResults,
    endorsementResults,
    missingItems,
    metItems,
    summary,
    renewalSubject,
    renewalBody,
    auditChecklist,
  }
}
