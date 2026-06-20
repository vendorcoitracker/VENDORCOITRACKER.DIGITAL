/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from 'react'
import type { ReactNode } from 'react'
import {
  buildEmptyAppDataState,
  buildSeedAppDataState,
  getPlanDefinition,
} from '../data/mockData'
import { useLocalStorage } from '../hooks/useLocalStorage'
import type {
  AlertStatus,
  AppDataState,
  AuditCategory,
  AuditEntry,
  CertificateRecord,
  COICheckDraft,
  COICheckResult,
  ComplianceAlert,
  DocumentRecord,
  DocumentStatus,
  RenewalTask,
  RenewalStatus,
  RequirementProfile,
  RequirementState,
  Vendor,
} from '../types'
import {
  AUTH_CHANGE_EVENT,
  getAuthSession,
} from '../utils/auth'
import {
  buildRecommendedNextAction,
  evaluateCOICheckDraft,
} from '../utils/compliance'

const STORAGE_KEY = 'vendorcoi-tracker:workspace-v1'

interface AppDataContextValue extends AppDataState {
  saveComplianceCheck: (
    draft: COICheckDraft,
    source?: string,
  ) => { vendor: Vendor; certificate: CertificateRecord; result: COICheckResult }
  updateDocumentStatus: (documentId: string, status: DocumentStatus) => void
  updateRenewalTaskStatus: (taskId: string, status: RenewalStatus) => void
  updateAlertStatus: (alertId: string, status: AlertStatus) => void
  updateRequirementState: (id: string, state: RequirementState) => void
  logAction: (
    action: string,
    subject: string,
    detail: string,
    category?: AuditCategory,
  ) => void
  resetWorkspace: () => void
  restoreEmptyWorkspace: () => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

const endorsementTypeMap = {
  additionalInsured: 'Additional insured endorsement',
  waiverOfSubrogation: 'Waiver of subrogation endorsement',
  primaryNonContributory: 'Primary non-contributory endorsement',
  completedOperations: 'Completed operations endorsement',
} as const

const currentActor = () => getAuthSession()?.name ?? 'Workspace owner'

const createAuditEntry = (
  action: string,
  subject: string,
  detail: string,
  category: AuditCategory = 'workspace',
): AuditEntry => ({
  id: crypto.randomUUID(),
  timestamp: new Date().toISOString(),
  actor: currentActor(),
  action,
  subject,
  detail,
  category,
})

const prependAudit = (state: AppDataState, entries: AuditEntry[]) => ({
  ...state,
  auditEntries: [...entries, ...state.auditEntries].slice(0, 80),
})

const normalizeName = (value: string) => value.trim().toLowerCase()

const buildDocumentRecords = (
  vendorId: string,
  certificateId: string,
  draft: COICheckDraft,
  result: COICheckResult,
  source: string,
  timestamp: string,
): DocumentRecord[] => {
  const baseName = draft.vendorName.trim().toLowerCase().replaceAll(/\s+/g, '-')

  return [
    {
      id: crypto.randomUUID(),
      vendorId,
      certificateId,
      fileName: `${baseName}-coi.pdf`,
      type: 'COI' as const,
      status: result.documentStatus,
      uploadedAt: timestamp,
      expiresAt: draft.expirationDate,
      source,
    },
    {
      id: crypto.randomUUID(),
      vendorId,
      certificateId: null,
      fileName: `${baseName}-w9.pdf`,
      type: 'W-9' as const,
      status: 'Pending review' as const,
      uploadedAt: timestamp,
      expiresAt: null,
      source,
    },
    ...result.endorsementResults
      .filter((endorsement) => endorsement.required)
      .map((endorsement): DocumentRecord => ({
        id: crypto.randomUUID(),
        vendorId,
        certificateId,
        fileName: `${baseName}-${endorsement.key}.pdf`,
        type: endorsementTypeMap[endorsement.key],
        status: endorsement.met ? 'Verified' : 'Needs endorsement',
        uploadedAt: timestamp,
        expiresAt: draft.expirationDate,
        source,
      })),
  ]
}

const inferAlertSource = (detail: string): ComplianceAlert['source'] => {
  const lower = detail.toLowerCase()

  if (lower.includes('endorsement')) {
    return 'Endorsement'
  }

  if (lower.includes('expire')) {
    return 'Expiry'
  }

  if (lower.includes('date') || lower.includes('certificate')) {
    return 'Document'
  }

  return 'Coverage'
}

const buildAlertRecords = (
  vendorId: string,
  result: COICheckResult,
  profile: RequirementProfile,
  dueDate: string,
) => {
  const alerts: ComplianceAlert[] = []

  if (result.daysToExpiry !== null && result.daysToExpiry <= profile.reviewWindowDays) {
    alerts.push({
      id: crypto.randomUUID(),
      vendorId,
      severity: result.daysToExpiry < 0 ? 'Blocked' : 'Watch',
      title:
        result.daysToExpiry < 0
          ? `COI expired ${Math.abs(result.daysToExpiry)} days ago`
          : `COI expires in ${result.daysToExpiry} days`,
      detail:
        result.daysToExpiry < 0
          ? 'Renewed insurance is required before the vendor can be cleared again.'
          : 'The vendor is inside the renewal window and should stay monitored until the updated packet is reviewed.',
      dueDate,
      owner: currentActor(),
      status: result.daysToExpiry < 0 ? 'Open' : 'Monitoring',
      source: 'Expiry',
    })
  }

  result.missingItems
    .filter((item) => !item.toLowerCase().includes('expired'))
    .slice(0, 2)
    .forEach((item) => {
      alerts.push({
        id: crypto.randomUUID(),
        vendorId,
        severity: 'Blocked',
        title: item,
        detail: buildRecommendedNextAction(result),
        dueDate,
        owner: currentActor(),
        status: 'Open',
        source: inferAlertSource(item),
      })
    })

  return alerts
}

const buildRenewalTask = (
  vendorId: string,
  draft: COICheckDraft,
  result: COICheckResult,
  timestamp: string,
): RenewalTask | null => {
  if (
    result.complianceStatus === 'Compliant' &&
    !(result.daysToExpiry !== null && result.daysToExpiry <= 30)
  ) {
    return null
  }

  const status: RenewalStatus =
    result.daysToExpiry !== null && result.daysToExpiry < 0
      ? 'Waiting on vendor'
      : result.daysToExpiry !== null && result.daysToExpiry <= 14
        ? 'Sent'
        : 'Drafted'

  return {
    id: crypto.randomUUID(),
    vendorId,
    dueDate: draft.expirationDate,
    status,
    owner: currentActor(),
    recipient: 'Awaiting vendor contact',
    subject: result.renewalSubject,
    body: result.renewalBody,
    lastSentAt:
      result.daysToExpiry !== null && result.daysToExpiry <= 14 ? timestamp : null,
    lastResponseAt: null,
  }
}

const applySessionToState = (state: AppDataState) => {
  const session = getAuthSession()

  if (!session) {
    return state
  }

  const plan = getPlanDefinition(session.planId)

  return {
    ...state,
    organization: {
      ...state.organization,
      name: session.company || state.organization.name,
      planId: session.planId,
      portfolioSize: session.portfolioSize || state.organization.portfolioSize,
      activeVendorCount:
        session.activeVendorCount || state.organization.activeVendorCount,
      teamSize: session.teamSize || state.organization.teamSize,
    },
    workspace: {
      ...state.workspace,
      name: session.workspaceName || state.workspace.name,
      renewalWindowDays: plan.renewalWindowDays,
    },
  }
}

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useLocalStorage<AppDataState>(
    STORAGE_KEY,
    applySessionToState(buildSeedAppDataState()),
  )

  useEffect(() => {
    const syncFromSession = () => {
      setState((current) => applySessionToState(current))
    }

    syncFromSession()
    window.addEventListener('storage', syncFromSession)
    window.addEventListener(AUTH_CHANGE_EVENT, syncFromSession)

    return () => {
      window.removeEventListener('storage', syncFromSession)
      window.removeEventListener(AUTH_CHANGE_EVENT, syncFromSession)
    }
  }, [setState])

  const saveComplianceCheck = useCallback(
    (draft: COICheckDraft, source = 'COI checker') => {
      let saved:
        | { vendor: Vendor; certificate: CertificateRecord; result: COICheckResult }
        | null = null

      setState((current) => {
        const profile =
          current.requirementProfiles.find((item) => item.id === draft.requirementProfileId) ??
          current.requirementProfiles[0]

        const result = evaluateCOICheckDraft(draft, current.requirementProfiles)
        const timestamp = new Date().toISOString()
        const existingVendor =
          current.vendors.find(
            (vendor) =>
              normalizeName(vendor.name) === normalizeName(draft.vendorName) &&
              vendor.requirementProfileId === draft.requirementProfileId,
          ) ?? null
        const vendorId = existingVendor?.id ?? crypto.randomUUID()
        const certificateId = existingVendor?.certificateId ?? crypto.randomUUID()

        const vendor: Vendor = {
          id: vendorId,
          name: draft.vendorName.trim() || 'New vendor review',
          category: draft.vendorType.trim() || 'Vendor',
          segment: profile.audience,
          location: existingVendor?.location ?? 'Pending location',
          serviceArea: existingVendor?.serviceArea ?? 'Pending assignment',
          primaryContact: existingVendor?.primaryContact ?? 'Awaiting vendor contact',
          contactEmail: existingVendor?.contactEmail ?? 'Awaiting vendor contact',
          requirementProfileId: profile.id,
          certificateId,
          complianceStatus: result.complianceStatus,
          riskTier: result.riskTier,
          nextReviewDate: draft.expirationDate,
          lastActivityAt: timestamp,
          nextAction: buildRecommendedNextAction(result),
          issues: result.missingItems,
          tags: existingVendor?.tags ?? [profile.audience, 'Checker save'],
          spendBand: existingVendor?.spendBand ?? 'Pending spend band',
        }

        const certificate: CertificateRecord = {
          id: certificateId,
          vendorId,
          brokerName: existingVendor
            ? current.certificates.find((item) => item.id === certificateId)?.brokerName ??
              'Broker pending'
            : 'Broker pending',
          carrierName: existingVendor
            ? current.certificates.find((item) => item.id === certificateId)?.carrierName ??
              'Carrier pending'
            : 'Carrier pending',
          policyNumber: existingVendor
            ? current.certificates.find((item) => item.id === certificateId)?.policyNumber ??
              'Pending policy number'
            : 'Pending policy number',
          effectiveDate: draft.effectiveDate,
          expirationDate: draft.expirationDate,
          reviewStatus: result.documentStatus,
          coverageResults: result.coverageResults,
          endorsements: draft.endorsements,
          lastReviewedAt: timestamp,
          source,
          notes: draft.notes.trim(),
        }

        const documents = buildDocumentRecords(
          vendorId,
          certificateId,
          draft,
          result,
          source,
          timestamp,
        )
        const alerts = buildAlertRecords(vendorId, result, profile, draft.expirationDate)
        const renewalTask = buildRenewalTask(vendorId, draft, result, timestamp)

        const nextState = {
          ...current,
          vendors: [
            vendor,
            ...current.vendors.filter((item) => item.id !== vendorId),
          ],
          certificates: [
            certificate,
            ...current.certificates.filter((item) => item.id !== certificateId),
          ],
          documents: [
            ...documents,
            ...current.documents.filter((item) => item.vendorId !== vendorId),
          ],
          alerts: [
            ...alerts,
            ...current.alerts.filter((item) => item.vendorId !== vendorId),
          ],
          renewalTasks: [
            ...(renewalTask ? [renewalTask] : []),
            ...current.renewalTasks.filter((item) => item.vendorId !== vendorId),
          ],
          requirementProfiles: current.requirementProfiles.map((item) =>
            item.id === profile.id && !item.linkedVendorIds.includes(vendorId)
              ? { ...item, linkedVendorIds: [vendorId, ...item.linkedVendorIds] }
              : item
          ),
        }

        saved = { vendor, certificate, result }

        return prependAudit(nextState, [
          createAuditEntry(
            existingVendor ? 'Updated vendor review' : 'Saved vendor from checker',
            vendor.name,
            `${source} set ${vendor.complianceStatus.toLowerCase()} status for ${profile.name}.`,
            'checker',
          ),
        ])
      })

      if (!saved) {
        throw new Error('Could not save the COI check result.')
      }

      return saved
    },
    [setState],
  )

  const updateDocumentStatus = useCallback(
    (documentId: string, status: DocumentStatus) => {
      setState((current) => {
        const document = current.documents.find((item) => item.id === documentId)

        if (!document) {
          return current
        }

        const nextDocuments = current.documents.map((item) =>
          item.id === documentId ? { ...item, status } : item,
        )
        const nextCertificates = document.certificateId
          ? current.certificates.map((certificate) =>
              certificate.id === document.certificateId
                ? {
                    ...certificate,
                    reviewStatus: status,
                    lastReviewedAt: new Date().toISOString(),
                  }
                : certificate,
            )
          : current.certificates

        return prependAudit(
          {
            ...current,
            documents: nextDocuments,
            certificates: nextCertificates,
          },
          [
            createAuditEntry(
              'Updated document status',
              document.fileName,
              `Marked document as ${status.toLowerCase()}.`,
              'document',
            ),
          ],
        )
      })
    },
    [setState],
  )

  const updateRenewalTaskStatus = useCallback(
    (taskId: string, status: RenewalStatus) => {
      setState((current) => {
        const task = current.renewalTasks.find((item) => item.id === taskId)

        if (!task) {
          return current
        }

        const timestamp = new Date().toISOString()

        return prependAudit(
          {
            ...current,
            renewalTasks: current.renewalTasks.map((item) =>
              item.id === taskId
                ? {
                    ...item,
                    status,
                    lastSentAt: status === 'Sent' ? timestamp : item.lastSentAt,
                    lastResponseAt:
                      status === 'Received' ? timestamp : item.lastResponseAt,
                  }
                : item,
            ),
          },
          [
            createAuditEntry(
              'Updated renewal task',
              task.subject,
              `Renewal task moved to ${status.toLowerCase()}.`,
              'renewal',
            ),
          ],
        )
      })
    },
    [setState],
  )

  const updateAlertStatus = useCallback(
    (alertId: string, status: AlertStatus) => {
      setState((current) => {
        const alert = current.alerts.find((item) => item.id === alertId)

        if (!alert) {
          return current
        }

        return prependAudit(
          {
            ...current,
            alerts: current.alerts.map((item) =>
              item.id === alertId ? { ...item, status } : item,
            ),
          },
          [
            createAuditEntry(
              'Updated compliance alert',
              alert.title,
              `Alert is now ${status.toLowerCase()}.`,
              'vendor',
            ),
          ],
        )
      })
    },
    [setState],
  )

  const updateRequirementState = useCallback(
    (id: string, stateName: RequirementState) => {
      setState((current) => {
        const profile = current.requirementProfiles.find((item) => item.id === id)

        if (!profile) {
          return current
        }

        return prependAudit(
          {
            ...current,
            requirementProfiles: current.requirementProfiles.map((item) =>
              item.id === id ? { ...item, state: stateName } : item,
            ),
          },
          [
            createAuditEntry(
              'Updated requirement profile',
              profile.name,
              `Requirement state changed to ${stateName.toLowerCase()}.`,
              'requirement',
            ),
          ],
        )
      })
    },
    [setState],
  )

  const logAction = useCallback(
    (
      action: string,
      subject: string,
      detail: string,
      category: AuditCategory = 'workspace',
    ) => {
      setState((current) =>
        prependAudit(current, [createAuditEntry(action, subject, detail, category)]),
      )
    },
    [setState],
  )

  const resetWorkspace = useCallback(() => {
    const resetState = applySessionToState(buildSeedAppDataState())
    setState(
      prependAudit(resetState, [
        createAuditEntry(
          'Reset workspace',
          resetState.workspace.name,
          'Restored the seeded vendor portfolio, document inbox, and renewal tasks.',
          'workspace',
        ),
      ]),
    )
  }, [setState])

  const restoreEmptyWorkspace = useCallback(() => {
    const emptyState = applySessionToState(buildEmptyAppDataState())
    setState(
      prependAudit(emptyState, [
        createAuditEntry(
          'Cleared workspace',
          emptyState.workspace.name,
          'Started from a blank vendor compliance workspace.',
          'workspace',
        ),
      ]),
    )
  }, [setState])

  const value = useMemo(
    () => ({
      ...state,
      saveComplianceCheck,
      updateDocumentStatus,
      updateRenewalTaskStatus,
      updateAlertStatus,
      updateRequirementState,
      logAction,
      resetWorkspace,
      restoreEmptyWorkspace,
    }),
    [
      state,
      saveComplianceCheck,
      updateDocumentStatus,
      updateRenewalTaskStatus,
      updateAlertStatus,
      updateRequirementState,
      logAction,
      resetWorkspace,
      restoreEmptyWorkspace,
    ],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export const useAppData = () => {
  const context = useContext(AppDataContext)

  if (!context) {
    throw new Error('useAppData must be used within AppDataProvider')
  }

  return context
}
