import { addDays } from 'date-fns'
import constructionSitePhoto from '../assets/photos/construction-site.jpg'
import operationsTeamPhoto from '../assets/photos/operations-team.jpg'
import propertyBuildingPhoto from '../assets/photos/property-building.jpg'
import type {
  AppDataState,
  AudienceSpotlight,
  AuthUser,
  COICheckDraft,
  ComplianceAlert,
  CoverageInputKey,
  CoverageInputMap,
  DocumentRecord,
  EndorsementMap,
  FAQItem,
  PlanId,
  PricingPlan,
  RequirementProfile,
  RenewalTask,
  ResourceGuide,
  Testimonial,
  Vendor,
} from '../types'
import {
  blankCoverageMap,
  blankEndorsementMap,
  buildRecommendedNextAction,
  coverageCatalog,
  endorsementCatalog,
  evaluateCOICheckDraft,
} from '../utils/compliance'

const isoOffset = (offsetDays: number, hour = 10, minute = 0) => {
  const date = addDays(new Date(), offsetDays)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

const million = (value: number) => value * 1_000_000

const createDraft = (
  draft: Omit<
    COICheckDraft,
    'coverages' | 'endorsements' | 'notes'
  > & {
    coverages?: Partial<CoverageInputMap>
    endorsements?: Partial<EndorsementMap>
    notes?: string
  },
): COICheckDraft => ({
  vendorName: draft.vendorName,
  vendorType: draft.vendorType,
  requirementProfileId: draft.requirementProfileId,
  effectiveDate: draft.effectiveDate,
  expirationDate: draft.expirationDate,
  coverages: {
    ...blankCoverageMap,
    ...draft.coverages,
  },
  endorsements: {
    ...blankEndorsementMap,
    ...draft.endorsements,
  },
  notes: draft.notes ?? '',
})

const coverageHelpText: Record<CoverageInputKey, string> = {
  generalLiability: 'Per occurrence limit listed on the COI.',
  workersComp: 'Employer liability or workers compensation limit.',
  commercialAuto: 'Use if the vendor drives or brings vehicles on site.',
  umbrella: 'Extra layer for higher-risk trades and construction work.',
  professionalLiability: 'Use for consultants, designers, or licensed professionals.',
  liquorLiability: 'Use for caterers or vendors serving alcohol.',
}

const inferAlertSource = (item: string): ComplianceAlert['source'] => {
  const lower = item.toLowerCase()

  if (lower.includes('endorsement')) {
    return 'Endorsement'
  }

  if (lower.includes('expired') || lower.includes('expiration')) {
    return 'Expiry'
  }

  if (lower.includes('certificate') || lower.includes('date')) {
    return 'Document'
  }

  return 'Coverage'
}

const endorsementDocumentTypeMap = {
  additionalInsured: 'Additional insured endorsement',
  waiverOfSubrogation: 'Waiver of subrogation endorsement',
  primaryNonContributory: 'Primary non-contributory endorsement',
  completedOperations: 'Completed operations endorsement',
} as const

const baseRequirementProfiles: Array<Omit<RequirementProfile, 'linkedVendorIds'>> = [
  {
    id: 'req-property-service',
    name: 'Property vendor standard',
    audience: 'Property management',
    summary:
      'For janitorial, landscaping, plumbing, and onsite service vendors working across occupied properties.',
    state: 'Live',
    reviewWindowDays: 30,
    requiredCoverages: [
      {
        inputKey: 'generalLiability',
        type: 'General liability',
        label: 'General liability',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'workersComp',
        type: 'Workers compensation',
        label: 'Workers compensation',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'commercialAuto',
        type: 'Commercial auto',
        label: 'Commercial auto',
        minLimit: million(1),
        required: true,
      },
    ],
    endorsements: ['additionalInsured', 'waiverOfSubrogation'],
  },
  {
    id: 'req-event-vendor',
    name: 'Event vendor standard',
    audience: 'Event venues',
    summary:
      'For caterers, security teams, production crews, and other vendors working inside venue operations.',
    state: 'Live',
    reviewWindowDays: 21,
    requiredCoverages: [
      {
        inputKey: 'generalLiability',
        type: 'General liability',
        label: 'General liability',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'commercialAuto',
        type: 'Commercial auto',
        label: 'Commercial auto',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'liquorLiability',
        type: 'Liquor liability',
        label: 'Liquor liability',
        minLimit: million(1),
        required: true,
      },
    ],
    endorsements: ['additionalInsured'],
  },
  {
    id: 'req-construction-sub',
    name: 'Construction subcontractor standard',
    audience: 'Construction offices',
    summary:
      'For trades and subcontractors entering active job sites with higher contractual insurance requirements.',
    state: 'Live',
    reviewWindowDays: 21,
    requiredCoverages: [
      {
        inputKey: 'generalLiability',
        type: 'General liability',
        label: 'General liability',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'workersComp',
        type: 'Workers compensation',
        label: 'Workers compensation',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'commercialAuto',
        type: 'Commercial auto',
        label: 'Commercial auto',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'umbrella',
        type: 'Umbrella',
        label: 'Umbrella',
        minLimit: million(2),
        required: true,
      },
    ],
    endorsements: [
      'additionalInsured',
      'waiverOfSubrogation',
      'primaryNonContributory',
      'completedOperations',
    ],
  },
  {
    id: 'req-small-biz-service',
    name: 'Small business service vendor',
    audience: 'Small business',
    summary:
      'For a lean operations team managing repair techs, cleaners, and delivery vendors without a full compliance staff.',
    state: 'Template',
    reviewWindowDays: 30,
    requiredCoverages: [
      {
        inputKey: 'generalLiability',
        type: 'General liability',
        label: 'General liability',
        minLimit: million(1),
        required: true,
      },
      {
        inputKey: 'workersComp',
        type: 'Workers compensation',
        label: 'Workers compensation',
        minLimit: 500_000,
        required: true,
      },
      {
        inputKey: 'commercialAuto',
        type: 'Commercial auto',
        label: 'Commercial auto',
        minLimit: 500_000,
        required: true,
      },
    ],
    endorsements: ['additionalInsured'],
  },
]

type SeedVendorDefinition = {
  id: string
  draft: COICheckDraft
  location: string
  serviceArea: string
  primaryContact: string
  contactEmail: string
  brokerName: string
  carrierName: string
  policyNumber: string
  source: string
  owner: string
  spendBand: string
  tags: string[]
  lastActivityAt: string
}

const seedVendorDefinitions: SeedVendorDefinition[] = [
  {
    id: 'vendor-sunset-janitorial',
    draft: createDraft({
      vendorName: 'Sunset Janitorial Services',
      vendorType: 'Janitorial',
      requirementProfileId: 'req-property-service',
      effectiveDate: isoOffset(-180),
      expirationDate: isoOffset(142),
      coverages: {
        generalLiability: million(2),
        workersComp: million(1),
        commercialAuto: million(1),
      },
      endorsements: {
        additionalInsured: true,
        waiverOfSubrogation: true,
      },
      notes:
        'Annual cleaning contract across 14 buildings. Broker packet is already attached to the master vendor file.',
    }),
    location: 'Phoenix, AZ',
    serviceArea: 'West residential portfolio',
    primaryContact: 'Maya Reynolds',
    contactEmail: 'maya@sunsetjanitorial.com',
    brokerName: 'Lighthouse Risk Partners',
    carrierName: 'Travelers',
    policyNumber: 'TRV-48190-GL',
    source: 'Broker portal',
    owner: 'Rina Patel',
    spendBand: '$48k / year',
    tags: ['Approved', 'Annual contract'],
    lastActivityAt: isoOffset(-3),
  },
  {
    id: 'vendor-skyline-electrical',
    draft: createDraft({
      vendorName: 'Skyline Electrical Group',
      vendorType: 'Electrical',
      requirementProfileId: 'req-construction-sub',
      effectiveDate: isoOffset(-240),
      expirationDate: isoOffset(14),
      coverages: {
        generalLiability: million(1),
        workersComp: million(1),
        commercialAuto: million(1),
        umbrella: million(2),
      },
      endorsements: {
        additionalInsured: true,
        waiverOfSubrogation: true,
        primaryNonContributory: true,
        completedOperations: true,
      },
      notes:
        'Approved trade partner. Renewal request is already staged because work continues through the end of the month.',
    }),
    location: 'Austin, TX',
    serviceArea: 'Tenant improvement program',
    primaryContact: 'Andre Cole',
    contactEmail: 'andre@skylineelectric.com',
    brokerName: 'Arc Contracting Insurance',
    carrierName: 'Liberty Mutual',
    policyNumber: 'LMI-90217-CON',
    source: 'Email upload',
    owner: 'Dylan Brooks',
    spendBand: '$220k / project cycle',
    tags: ['Watch', 'Renewal in flight'],
    lastActivityAt: isoOffset(-1),
  },
  {
    id: 'vendor-harbor-catering',
    draft: createDraft({
      vendorName: 'Harbor Catering Co.',
      vendorType: 'Catering',
      requirementProfileId: 'req-event-vendor',
      effectiveDate: isoOffset(-110),
      expirationDate: isoOffset(76),
      coverages: {
        generalLiability: million(1),
        commercialAuto: 0,
        liquorLiability: 0,
      },
      endorsements: {
        additionalInsured: true,
      },
      notes:
        'Approved for staff meals last quarter, but the current packet is missing the vehicle and liquor layers required for public events.',
    }),
    location: 'Nashville, TN',
    serviceArea: 'Public event calendar',
    primaryContact: 'Talia Brooks',
    contactEmail: 'talia@harborcatering.com',
    brokerName: 'Riverbend Insurance',
    carrierName: 'CNA',
    policyNumber: 'CNA-33810-EVT',
    source: 'Venue inbox',
    owner: 'Marcus Lee',
    spendBand: '$12k / event weekend',
    tags: ['Blocked', 'Venue vendor'],
    lastActivityAt: isoOffset(-5),
  },
  {
    id: 'vendor-blue-oak-maintenance',
    draft: createDraft({
      vendorName: 'Blue Oak Maintenance',
      vendorType: 'Maintenance',
      requirementProfileId: 'req-small-biz-service',
      effectiveDate: isoOffset(-75),
      expirationDate: isoOffset(58),
      coverages: {
        generalLiability: million(1),
        workersComp: 500_000,
        commercialAuto: 500_000,
      },
      endorsements: {
        additionalInsured: false,
      },
      notes:
        'Coverage limits are fine, but the additional insured endorsement was not attached to the latest upload.',
    }),
    location: 'Boulder, CO',
    serviceArea: 'Retail and office repairs',
    primaryContact: 'Paula Kim',
    contactEmail: 'paula@blueoakmaint.com',
    brokerName: 'Summit Commercial',
    carrierName: 'Nationwide',
    policyNumber: 'NW-11827-SMB',
    source: 'Shared drive import',
    owner: 'Leah Porter',
    spendBand: '$3k / month',
    tags: ['Needs endorsement'],
    lastActivityAt: isoOffset(-2),
  },
  {
    id: 'vendor-atlas-framing',
    draft: createDraft({
      vendorName: 'Atlas Framing Group',
      vendorType: 'Framing',
      requirementProfileId: 'req-construction-sub',
      effectiveDate: isoOffset(-260),
      expirationDate: isoOffset(-6),
      coverages: {
        generalLiability: million(1),
        workersComp: million(1),
        commercialAuto: million(1),
        umbrella: million(1),
      },
      endorsements: {
        additionalInsured: true,
        waiverOfSubrogation: false,
        primaryNonContributory: true,
        completedOperations: true,
      },
      notes:
        'High-risk vendor state for demo purposes: expired certificate, umbrella short, and waiver endorsement missing.',
    }),
    location: 'Tampa, FL',
    serviceArea: 'Ground-up build schedule',
    primaryContact: 'Luis Ortega',
    contactEmail: 'luis@atlasframing.com',
    brokerName: 'Builders Risk Desk',
    carrierName: 'Zurich',
    policyNumber: 'ZUR-77144-FRM',
    source: 'Broker escalation',
    owner: 'Dylan Brooks',
    spendBand: '$410k / project cycle',
    tags: ['High risk', 'Do not schedule'],
    lastActivityAt: isoOffset(-1),
  },
  {
    id: 'vendor-parkside-landscaping',
    draft: createDraft({
      vendorName: 'Parkside Landscaping',
      vendorType: 'Landscaping',
      requirementProfileId: 'req-property-service',
      effectiveDate: isoOffset(-90),
      expirationDate: isoOffset(48),
      coverages: {
        generalLiability: million(1),
        workersComp: 0,
        commercialAuto: million(1),
      },
      endorsements: {
        additionalInsured: true,
        waiverOfSubrogation: true,
      },
      notes:
        'The COI was uploaded, but the workers compensation line was left blank after a policy change.',
    }),
    location: 'Charlotte, NC',
    serviceArea: 'Garden and grounds care',
    primaryContact: 'Nia Walters',
    contactEmail: 'nia@parksideland.com',
    brokerName: 'Evergreen Insurance',
    carrierName: 'Auto-Owners',
    policyNumber: 'AOI-67210-LND',
    source: 'Vendor upload',
    owner: 'Rina Patel',
    spendBand: '$26k / year',
    tags: ['Coverage gap'],
    lastActivityAt: isoOffset(-4),
  },
]

export const salesEmail = 'team@vendorcoitracker.digital'
export const companyWebsite = 'https://vendorcoitracker.digital'
export const companyLinkedIn = 'https://www.linkedin.com/company/vendorcoi-tracker'

export const pricingPlans: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: 149,
    yearlyPrice: 1490,
    blurb:
      'For one operator or small team that needs a reliable vendor status board, renewal reminders, and one live requirement library.',
    cta: 'Start Starter',
    limit: 'Up to 75 active vendors, 1 workspace, 30-day renewal window',
    renewalWindowDays: 30,
    badge: 'Fastest setup',
    features: [
      'Vendor directory with live status',
      'COI checker and requirement templates',
      'Renewal drafts and document inbox',
      'CSV export and audit packet printouts',
    ],
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    monthlyPrice: 399,
    yearlyPrice: 3990,
    blurb:
      'For multi-site teams balancing multiple vendor programs, more reviewers, and a larger renewal queue.',
    cta: 'Start Portfolio',
    limit: 'Up to 250 active vendors, multi-profile requirements, 45-day renewal window',
    renewalWindowDays: 45,
    badge: 'Best fit',
    features: [
      'Everything in Starter',
      'Multiple requirement profiles by site or vendor class',
      'Renewal calendar and risk board',
      'Workspace-level audit history for reviews and exports',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: null,
    yearlyPrice: null,
    blurb:
      'For larger compliance programs that need private deployment options, custom workflows, and procurement support.',
    cta: 'Talk to sales',
    limit: 'Custom vendor volume, custom workflows, procurement and security review',
    renewalWindowDays: 60,
    badge: 'Custom rollout',
    features: [
      'Everything in Portfolio',
      'Custom review rules and escalation paths',
      'Private deployment planning',
      'Security, procurement, and rollout support',
    ],
  },
]

export const getPlanDefinition = (planId: PlanId) =>
  pricingPlans.find((plan) => plan.id === planId) ?? pricingPlans[1]

export const portfolioSizeOptions = [
  '1-5 locations',
  '6-15 locations',
  '16-40 locations',
  '41-100 locations',
  '100+ locations',
]

export const activeVendorCountOptions = [
  '1-25 vendors',
  '26-75 vendors',
  '76-250 vendors',
  '251-750 vendors',
  '750+ vendors',
]

export const teamSizeOptions = [
  'Solo operator',
  '2-5 reviewers',
  '6-15 reviewers',
  '16-50 reviewers',
  '50+ reviewers',
]

export const painPointOptions = [
  'Too many expiring COIs',
  'Missing endorsements block approvals',
  'No single vendor readiness board',
  'Renewal outreach is still manual',
  'Audit packets take too long to assemble',
]

export const timelineOptions = [
  'This month',
  'This quarter',
  'Next quarter',
  'Planning ahead',
]

export const coverageFieldOrder = coverageCatalog.map((coverage) => ({
  key: coverage.key,
  label: coverage.label,
  helper: coverageHelpText[coverage.key],
}))

export const endorsementFieldOrder = endorsementCatalog

export const audienceSpotlights: AudienceSpotlight[] = [
  {
    title: 'Property managers',
    copy:
      'Track janitorial, landscaping, and repair vendors before anyone is cleared for onsite work.',
    image: propertyBuildingPhoto,
    segment: 'Property management',
  },
  {
    title: 'Event venues',
    copy:
      'See at a glance which caterers, security teams, and production crews still need corrected packets.',
    image: operationsTeamPhoto,
    segment: 'Event venues',
  },
  {
    title: 'Construction offices',
    copy:
      'Keep higher-risk trades inside the right endorsement and umbrella rules before they hit the schedule.',
    image: constructionSitePhoto,
    segment: 'Construction offices',
  },
  {
    title: 'Small businesses',
    copy:
      'Replace spreadsheet chasing with one place to review vendor readiness, documents, and renewals.',
    image: operationsTeamPhoto,
    segment: 'Small business',
  },
]

export const testimonials: Testimonial[] = [
  {
    quote:
      'We stopped asking, “Did anyone check this vendor?” because the board answers it in one screen.',
    name: 'Kelsey Morgan',
    role: 'Regional operations manager',
    company: 'Blue Harbor Property Group',
  },
  {
    quote:
      'The renewal drafts alone saved our venue team hours every week during event season.',
    name: 'Devin Ross',
    role: 'Venue compliance lead',
    company: 'Mercury Hall',
  },
  {
    quote:
      'Construction vendors move fast. The risk board gave our PMs one place to see what would block mobilization.',
    name: 'Sofia Alvarez',
    role: 'Preconstruction coordinator',
    company: 'Ridgepoint Builders',
  },
  {
    quote:
      'It made our insurance review process legible for the first time. That alone changed how we onboard vendors.',
    name: 'Jordan Kim',
    role: 'Operations director',
    company: 'Northline Retail Services',
  },
]

export const faqItems: FAQItem[] = [
  {
    question: 'Who is VendorCOI Tracker built for?',
    answer:
      'VendorCOI Tracker is built for property managers, event venues, construction offices, and small businesses that hire outside vendors and need a faster way to confirm insurance before work begins.',
  },
  {
    question: 'What does the checker actually review?',
    answer:
      'The checker compares uploaded or typed-in coverage limits, dates, and endorsement flags against a saved requirement profile. It returns readiness, expiry urgency, missing items, and a renewal email draft.',
  },
  {
    question: 'Does it replace a broker or legal review?',
    answer:
      'No. This v1 is an operations tool. It helps teams organize the review, catch obvious gaps, and keep an audit trail, but the final insurance and contractual decisions still sit with the business, broker, or counsel.',
  },
  {
    question: 'Can one workspace manage different vendor requirement templates?',
    answer:
      'Yes. The Portfolio and Enterprise tiers are designed around multiple requirement profiles, so a construction office, event venue, and general property program can each keep their own rules.',
  },
  {
    question: 'What happens after a COI check is saved?',
    answer:
      'The vendor record appears in the dashboard with its status, document record, alerts, renewal task, and audit history so the review can continue without retyping the packet.',
  },
]

export const resourceGuides: ResourceGuide[] = [
  {
    category: 'Checklist',
    title: 'Property vendor onboarding checklist',
    description:
      'A same-day checklist for janitorial, landscaping, and repair vendors entering occupied properties.',
    body:
      'Use this checklist before a property vendor is approved for site access. Confirm the vendor legal name, verify the COI dates, match general liability and workers compensation to your standard, and make sure the additional insured and waiver endorsements are on file before access is granted.',
    checklist: [
      'Match the named insured to the vendor agreement.',
      'Confirm COI effective and expiration dates.',
      'Check general liability, workers compensation, and commercial auto limits.',
      'Save the additional insured and waiver endorsements.',
      'Log the next review date before closing the task.',
    ],
  },
  {
    category: 'Template',
    title: 'Venue vendor requirement memo',
    description:
      'A short internal memo for venue teams coordinating caterers, security, and production crews.',
    body:
      'For public-facing events, venue teams should confirm general liability, commercial auto, and liquor liability as applicable. The vendor should not be moved to approved until the packet is complete and the venue is listed as additional insured where required.',
    checklist: [
      'Separate food-only vendors from vendors serving alcohol.',
      'Hold the schedule if commercial auto is missing for onsite vehicles.',
      'Keep one shared due date for COI and endorsements.',
    ],
  },
  {
    category: 'Playbook',
    title: 'Construction endorsement review playbook',
    description:
      'A field-tested review flow for subcontractors with tighter endorsement and umbrella requirements.',
    body:
      'Construction reviews should confirm umbrella limits, additional insured wording, waiver of subrogation, primary non-contributory language, and completed operations support before mobilization. Missing one of those items should leave the vendor in blocked status until corrected.',
    checklist: [
      'Review umbrella limits against the contract.',
      'Check all four construction endorsements before site access.',
      'Escalate expired packets immediately to the PM and vendor contact.',
    ],
  },
  {
    category: 'Audit',
    title: 'Quarterly audit packet outline',
    description:
      'A simple structure for the PDF or print packet you share during an internal compliance review.',
    body:
      'A strong audit packet should show the current vendor board, document counts by status, expiring COIs by month, open blocked vendors, and the most recent renewal outreach. The goal is to make the review usable in one sitting.',
    checklist: [
      'Export the current vendor board.',
      'Attach expiring COIs for the next 60 days.',
      'Include open blocked vendors and next actions.',
      'Append the most recent audit activity from the workspace.',
    ],
  },
]

export const checkerScenarioOptions: Array<{
  id: string
  label: string
  draft: COICheckDraft
}> = [
  {
    id: 'compliant-property-vendor',
    label: 'Compliant janitorial vendor',
    draft: createDraft({
      vendorName: 'Sunset Janitorial Services',
      vendorType: 'Janitorial',
      requirementProfileId: 'req-property-service',
      effectiveDate: isoOffset(-180),
      expirationDate: isoOffset(142),
      coverages: {
        generalLiability: million(2),
        workersComp: million(1),
        commercialAuto: million(1),
      },
      endorsements: {
        additionalInsured: true,
        waiverOfSubrogation: true,
      },
      notes: 'Annual cleaning contract across occupied residential buildings.',
    }),
  },
  {
    id: 'expiring-construction-vendor',
    label: 'Construction vendor expiring in 14 days',
    draft: createDraft({
      vendorName: 'Skyline Electrical Group',
      vendorType: 'Electrical',
      requirementProfileId: 'req-construction-sub',
      effectiveDate: isoOffset(-240),
      expirationDate: isoOffset(14),
      coverages: {
        generalLiability: million(1),
        workersComp: million(1),
        commercialAuto: million(1),
        umbrella: million(2),
      },
      endorsements: {
        additionalInsured: true,
        waiverOfSubrogation: true,
        primaryNonContributory: true,
        completedOperations: true,
      },
      notes: 'Renewal request is already underway with the broker.',
    }),
  },
  {
    id: 'missing-event-coverage',
    label: 'Event vendor missing required coverage',
    draft: createDraft({
      vendorName: 'Harbor Catering Co.',
      vendorType: 'Catering',
      requirementProfileId: 'req-event-vendor',
      effectiveDate: isoOffset(-110),
      expirationDate: isoOffset(76),
      coverages: {
        generalLiability: million(1),
        commercialAuto: 0,
        liquorLiability: 0,
      },
      endorsements: {
        additionalInsured: true,
      },
      notes: 'Vendor wants to serve alcohol during an outdoor event weekend.',
    }),
  },
  {
    id: 'expired-and-missing-endorsement',
    label: 'Expired COI with endorsement gaps',
    draft: createDraft({
      vendorName: 'Atlas Framing Group',
      vendorType: 'Framing',
      requirementProfileId: 'req-construction-sub',
      effectiveDate: isoOffset(-260),
      expirationDate: isoOffset(-6),
      coverages: {
        generalLiability: million(1),
        workersComp: million(1),
        commercialAuto: million(1),
        umbrella: million(1),
      },
      endorsements: {
        additionalInsured: true,
        waiverOfSubrogation: false,
        primaryNonContributory: true,
        completedOperations: true,
      },
      notes: 'Packet is expired and missing a required endorsement.',
    }),
  },
]

const buildSeedBundle = (
  definition: SeedVendorDefinition,
  requirementProfiles: RequirementProfile[],
) => {
  const profile = requirementProfiles.find(
    (item) => item.id === definition.draft.requirementProfileId,
  )

  if (!profile) {
    throw new Error(`Missing requirement profile for ${definition.id}`)
  }

  const result = evaluateCOICheckDraft(definition.draft, requirementProfiles)
  const certificateId = `cert-${definition.id}`

  const vendor: Vendor = {
    id: definition.id,
    name: definition.draft.vendorName,
    category: definition.draft.vendorType,
    segment: profile.audience,
    location: definition.location,
    serviceArea: definition.serviceArea,
    primaryContact: definition.primaryContact,
    contactEmail: definition.contactEmail,
    requirementProfileId: profile.id,
    certificateId,
    complianceStatus: result.complianceStatus,
    riskTier: result.riskTier,
    nextReviewDate: definition.draft.expirationDate,
    lastActivityAt: definition.lastActivityAt,
    nextAction: buildRecommendedNextAction(result),
    issues: result.missingItems,
    tags: definition.tags,
    spendBand: definition.spendBand,
  }

  const certificate = {
    id: certificateId,
    vendorId: definition.id,
    brokerName: definition.brokerName,
    carrierName: definition.carrierName,
    policyNumber: definition.policyNumber,
    effectiveDate: definition.draft.effectiveDate,
    expirationDate: definition.draft.expirationDate,
    reviewStatus: result.documentStatus,
    coverageResults: result.coverageResults,
    endorsements: definition.draft.endorsements,
    lastReviewedAt: definition.lastActivityAt,
    source: definition.source,
    notes: definition.draft.notes,
  }

  const documents: DocumentRecord[] = [
    {
      id: `doc-${definition.id}-coi`,
      vendorId: definition.id,
      certificateId,
      fileName: `${definition.draft.vendorName.toLowerCase().replaceAll(' ', '-')}-coi.pdf`,
      type: 'COI' as const,
      status: result.documentStatus,
      uploadedAt: definition.lastActivityAt,
      expiresAt: definition.draft.expirationDate,
      source: definition.source,
    },
    {
      id: `doc-${definition.id}-w9`,
      vendorId: definition.id,
      certificateId: null,
      fileName: `${definition.draft.vendorName.toLowerCase().replaceAll(' ', '-')}-w9.pdf`,
      type: 'W-9' as const,
      status: 'Verified' as const,
      uploadedAt: definition.lastActivityAt,
      expiresAt: null,
      source: definition.source,
    },
    ...result.endorsementResults
      .filter((endorsement) => endorsement.required)
      .map((endorsement): DocumentRecord => ({
        id: `doc-${definition.id}-${endorsement.key}`,
        vendorId: definition.id,
        certificateId,
        fileName: `${definition.draft.vendorName
          .toLowerCase()
          .replaceAll(' ', '-')}-${endorsement.key}.pdf`,
        type: endorsementDocumentTypeMap[endorsement.key],
        status: endorsement.met ? 'Verified' : 'Needs endorsement',
        uploadedAt: definition.lastActivityAt,
        expiresAt: definition.draft.expirationDate,
        source: definition.source,
      })),
  ]

  const alerts: ComplianceAlert[] = []

  if (result.daysToExpiry !== null && result.daysToExpiry <= profile.reviewWindowDays) {
    alerts.push({
      id: `alert-${definition.id}-expiry`,
      vendorId: definition.id,
      severity: result.daysToExpiry < 0 ? 'Blocked' : 'Watch',
      title:
        result.daysToExpiry < 0
          ? `COI expired ${Math.abs(result.daysToExpiry)} days ago`
          : `COI expires in ${result.daysToExpiry} days`,
      detail:
        result.daysToExpiry < 0
          ? 'Work should stay blocked until the broker sends a renewed certificate.'
          : 'Renewal outreach should stay active until the updated packet is received and reviewed.',
      dueDate: definition.draft.expirationDate,
      owner: definition.owner,
      status: result.daysToExpiry < 0 ? 'Open' : 'Monitoring',
      source: 'Expiry',
    })
  }

  result.missingItems
    .filter((item) => !item.toLowerCase().includes('expired'))
    .slice(0, 2)
    .forEach((item, index) => {
      alerts.push({
        id: `alert-${definition.id}-${index + 1}`,
        vendorId: definition.id,
        severity: 'Blocked',
        title: item,
        detail: buildRecommendedNextAction(result),
        dueDate: definition.draft.expirationDate,
        owner: definition.owner,
        status: 'Open',
        source: inferAlertSource(item),
      })
    })

  const renewalTasks: RenewalTask[] =
    result.complianceStatus === 'Compliant' &&
    !(result.daysToExpiry !== null && result.daysToExpiry <= profile.reviewWindowDays)
      ? []
      : [
          {
            id: `renewal-${definition.id}`,
            vendorId: definition.id,
            dueDate: definition.draft.expirationDate,
            status:
              result.daysToExpiry !== null && result.daysToExpiry < 0
                ? ('Waiting on vendor' as const)
                : result.daysToExpiry !== null && result.daysToExpiry <= 14
                  ? ('Sent' as const)
                  : ('Drafted' as const),
            owner: definition.owner,
            recipient: definition.contactEmail,
            subject: result.renewalSubject,
            body: result.renewalBody,
            lastSentAt:
              result.daysToExpiry !== null && result.daysToExpiry <= 14
                ? definition.lastActivityAt
                : null,
            lastResponseAt: null,
          },
        ]

  return {
    vendor,
    certificate,
    documents,
    alerts,
    renewalTasks,
  }
}

const buildBaseRequirementProfiles = (): RequirementProfile[] =>
  baseRequirementProfiles.map((profile) => ({
    ...profile,
    linkedVendorIds: [],
  }))

export const buildSeedAppDataState = (): AppDataState => {
  const requirementProfiles = buildBaseRequirementProfiles()
  const bundles = seedVendorDefinitions.map((definition) =>
    buildSeedBundle(definition, requirementProfiles),
  )
  const vendors = bundles.map((bundle) => bundle.vendor)
  const certificates = bundles.map((bundle) => bundle.certificate)
  const alerts = bundles.flatMap((bundle) => bundle.alerts)
  const renewalTasks = bundles.flatMap((bundle) => bundle.renewalTasks)
  const documents = bundles.flatMap((bundle) => bundle.documents)
  const linkedProfiles = requirementProfiles.map((profile) => ({
    ...profile,
    linkedVendorIds: vendors
      .filter((vendor) => vendor.requirementProfileId === profile.id)
      .map((vendor) => vendor.id),
  }))

  return {
    organization: {
      id: 'org-northline',
      name: 'Northline Operations Group',
      planId: 'portfolio',
      portfolioSize: portfolioSizeOptions[2],
      activeVendorCount: activeVendorCountOptions[2],
      teamSize: teamSizeOptions[1],
      createdAt: isoOffset(-200),
    },
    workspace: {
      id: 'workspace-vendor-compliance',
      organizationId: 'org-northline',
      name: 'Northline vendor compliance',
      region: 'United States',
      renewalWindowDays: 45,
      defaultRequirementProfileId: 'req-property-service',
    },
    requirementProfiles: linkedProfiles,
    vendors,
    certificates,
    alerts,
    renewalTasks,
    documents,
    auditEntries: [
      {
        id: 'audit-workspace-seed',
        timestamp: isoOffset(-2, 8, 15),
        actor: 'VendorCOI Tracker',
        action: 'Seeded workspace',
        subject: 'Northline vendor compliance',
        detail:
          'Loaded requirement profiles, vendor statuses, renewal tasks, and document records for the demo workspace.',
        category: 'workspace',
      },
      {
        id: 'audit-renewal-watch',
        timestamp: isoOffset(-1, 9, 10),
        actor: 'Rina Patel',
        action: 'Queued renewal follow-up',
        subject: 'Skyline Electrical Group',
        detail: 'Renewal email was staged because the COI enters the review window in 14 days.',
        category: 'renewal',
      },
      {
        id: 'audit-blocked-vendor',
        timestamp: isoOffset(-1, 11, 45),
        actor: 'Dylan Brooks',
        action: 'Blocked vendor from scheduling',
        subject: 'Atlas Framing Group',
        detail:
          'Expired certificate and endorsement gaps left the vendor in blocked status pending broker correction.',
        category: 'vendor',
      },
      {
        id: 'audit-document-review',
        timestamp: isoOffset(-3, 13, 5),
        actor: 'Leah Porter',
        action: 'Reviewed document packet',
        subject: 'Blue Oak Maintenance',
        detail: 'Confirmed the COI but flagged the missing additional insured endorsement.',
        category: 'document',
      },
      {
        id: 'audit-export',
        timestamp: isoOffset(-5, 16, 25),
        actor: 'Marcus Lee',
        action: 'Prepared audit packet',
        subject: 'Venue vendor program',
        detail: 'Printed the vendor status packet for the monthly venue risk review.',
        category: 'export',
      },
    ],
  }
}

export const buildEmptyAppDataState = (): AppDataState => ({
  organization: {
    id: 'org-northline',
    name: 'Northline Operations Group',
    planId: 'starter',
    portfolioSize: portfolioSizeOptions[1],
    activeVendorCount: activeVendorCountOptions[1],
    teamSize: teamSizeOptions[0],
    createdAt: isoOffset(-30),
  },
  workspace: {
    id: 'workspace-vendor-compliance',
    organizationId: 'org-northline',
    name: 'Northline vendor compliance',
    region: 'United States',
    renewalWindowDays: 30,
    defaultRequirementProfileId: 'req-property-service',
  },
  requirementProfiles: buildBaseRequirementProfiles(),
  vendors: [],
  certificates: [],
  alerts: [],
  renewalTasks: [],
  documents: [],
  auditEntries: [],
})

export const demoAuthUser: AuthUser = {
  id: 'auth-demo-owner',
  name: 'Rina Patel',
  email: 'rina@northlineops.com',
  company: 'Northline Operations Group',
  workspaceName: 'Northline vendor compliance',
  planId: 'portfolio',
  portfolioSize: portfolioSizeOptions[2],
  activeVendorCount: activeVendorCountOptions[2],
  teamSize: teamSizeOptions[1],
  password: 'VendorReady2026!',
  createdAt: isoOffset(-20),
}
