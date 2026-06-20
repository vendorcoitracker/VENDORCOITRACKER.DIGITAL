export type PlanId = 'starter' | 'portfolio' | 'enterprise'

export type BillingCycle = 'monthly' | 'annual'

export type ComplianceStatus = 'Compliant' | 'Watch' | 'Blocked'

export type RiskTier = 'Low' | 'Moderate' | 'High' | 'Critical'

export type RequirementState = 'Live' | 'Template' | 'Draft'

export type AlertStatus = 'Open' | 'Monitoring' | 'Resolved'

export type RenewalStatus = 'Drafted' | 'Sent' | 'Waiting on vendor' | 'Received'

export type DocumentStatus =
  | 'Verified'
  | 'Pending review'
  | 'Expiring soon'
  | 'Expired'
  | 'Missing'
  | 'Needs endorsement'

export type VendorSegment =
  | 'Property management'
  | 'Event venues'
  | 'Construction offices'
  | 'Small business'

export type CoverageInputKey =
  | 'generalLiability'
  | 'workersComp'
  | 'commercialAuto'
  | 'umbrella'
  | 'professionalLiability'
  | 'liquorLiability'

export type CoverageType =
  | 'General liability'
  | 'Workers compensation'
  | 'Commercial auto'
  | 'Umbrella'
  | 'Professional liability'
  | 'Liquor liability'

export type EndorsementKey =
  | 'additionalInsured'
  | 'waiverOfSubrogation'
  | 'primaryNonContributory'
  | 'completedOperations'

export type AuditCategory =
  | 'checker'
  | 'vendor'
  | 'document'
  | 'renewal'
  | 'requirement'
  | 'workspace'
  | 'export'

export interface Organization {
  id: string
  name: string
  planId: PlanId
  portfolioSize: string
  activeVendorCount: string
  teamSize: string
  createdAt: string
}

export interface Workspace {
  id: string
  organizationId: string
  name: string
  region: string
  renewalWindowDays: number
  defaultRequirementProfileId: string
}

export interface RequirementCoverage {
  inputKey: CoverageInputKey
  type: CoverageType
  label: string
  minLimit: number
  required: boolean
}

export interface RequirementProfile {
  id: string
  name: string
  audience: VendorSegment
  summary: string
  state: RequirementState
  requiredCoverages: RequirementCoverage[]
  endorsements: EndorsementKey[]
  reviewWindowDays: number
  linkedVendorIds: string[]
}

export interface CoverageRecord {
  inputKey: CoverageInputKey
  type: CoverageType
  label: string
  requiredLimit: number
  providedLimit: number
  status: 'Met' | 'Missing' | 'Below required' | 'Not required'
  note?: string
}

export interface EndorsementResult {
  key: EndorsementKey
  label: string
  required: boolean
  met: boolean
}

export interface CertificateRecord {
  id: string
  vendorId: string
  brokerName: string
  carrierName: string
  policyNumber: string
  effectiveDate: string
  expirationDate: string
  reviewStatus: DocumentStatus
  coverageResults: CoverageRecord[]
  endorsements: Record<EndorsementKey, boolean>
  lastReviewedAt: string
  source: string
  notes: string
}

export interface Vendor {
  id: string
  name: string
  category: string
  segment: VendorSegment
  location: string
  serviceArea: string
  primaryContact: string
  contactEmail: string
  requirementProfileId: string
  certificateId: string | null
  complianceStatus: ComplianceStatus
  riskTier: RiskTier
  nextReviewDate: string | null
  lastActivityAt: string
  nextAction: string
  issues: string[]
  tags: string[]
  spendBand: string
}

export interface ComplianceAlert {
  id: string
  vendorId: string
  severity: Extract<ComplianceStatus, 'Watch' | 'Blocked'>
  title: string
  detail: string
  dueDate: string
  owner: string
  status: AlertStatus
  source: 'Expiry' | 'Coverage' | 'Endorsement' | 'Document'
}

export interface RenewalTask {
  id: string
  vendorId: string
  dueDate: string
  status: RenewalStatus
  owner: string
  recipient: string
  subject: string
  body: string
  lastSentAt: string | null
  lastResponseAt: string | null
}

export interface DocumentRecord {
  id: string
  vendorId: string
  certificateId: string | null
  fileName: string
  type:
    | 'COI'
    | 'Additional insured endorsement'
    | 'Waiver of subrogation endorsement'
    | 'Primary non-contributory endorsement'
    | 'Completed operations endorsement'
    | 'W-9'
  status: DocumentStatus
  uploadedAt: string
  expiresAt: string | null
  source: string
}

export interface AuditEntry {
  id: string
  timestamp: string
  actor: string
  action: string
  subject: string
  detail: string
  category: AuditCategory
}

export interface PricingPlan {
  id: PlanId
  name: string
  monthlyPrice: number | null
  yearlyPrice: number | null
  blurb: string
  cta: string
  limit: string
  renewalWindowDays: number
  features: string[]
  badge?: string
}

export interface FAQItem {
  question: string
  answer: string
}

export interface ResourceGuide {
  title: string
  category: string
  description: string
  body: string
  checklist?: string[]
}

export interface Testimonial {
  quote: string
  name: string
  role: string
  company: string
}

export interface AudienceSpotlight {
  title: string
  copy: string
  image: string
  segment: VendorSegment
}

export type CoverageInputMap = Record<CoverageInputKey, number>

export type EndorsementMap = Record<EndorsementKey, boolean>

export interface COICheckDraft {
  vendorName: string
  vendorType: string
  requirementProfileId: string
  effectiveDate: string
  expirationDate: string
  coverages: CoverageInputMap
  endorsements: EndorsementMap
  notes: string
}

export interface COICheckResult {
  complianceStatus: ComplianceStatus
  riskTier: RiskTier
  expiryState: string
  documentStatus: DocumentStatus
  daysToExpiry: number | null
  coverageResults: CoverageRecord[]
  endorsementResults: EndorsementResult[]
  missingItems: string[]
  metItems: string[]
  summary: string
  renewalSubject: string
  renewalBody: string
  auditChecklist: string[]
}

export interface AppDataState {
  organization: Organization
  workspace: Workspace
  requirementProfiles: RequirementProfile[]
  vendors: Vendor[]
  certificates: CertificateRecord[]
  alerts: ComplianceAlert[]
  renewalTasks: RenewalTask[]
  documents: DocumentRecord[]
  auditEntries: AuditEntry[]
}

export interface AuthUser {
  id: string
  name: string
  email: string
  company: string
  workspaceName: string
  planId: PlanId
  portfolioSize: string
  activeVendorCount: string
  teamSize: string
  password: string
  createdAt: string
}

export interface AuthSession {
  id: string
  name: string
  email: string
  company: string
  workspaceName: string
  planId: PlanId
  portfolioSize: string
  activeVendorCount: string
  teamSize: string
  signedInAt: string
}
