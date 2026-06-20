import type {
  ComplianceAlert,
  DocumentRecord,
  PricingPlan,
  RequirementProfile,
  Vendor,
  CertificateRecord,
} from '../types'
import {
  formatCompactCurrency,
  formatDateTime,
  formatLongDate,
  formatShortDate,
  slugify,
} from './formatting'

export const downloadFile = (
  fileName: string,
  content: string,
  mimeType: string,
) => {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export const copyText = async (content: string) => {
  try {
    await navigator.clipboard.writeText(content)
    return true
  } catch {
    const textArea = document.createElement('textarea')
    textArea.value = content
    textArea.style.position = 'fixed'
    textArea.style.opacity = '0'
    document.body.appendChild(textArea)
    textArea.select()
    const result = document.execCommand('copy')
    textArea.remove()
    return result
  }
}

const renderCoverageLines = (certificate: CertificateRecord) =>
  certificate.coverageResults
    .filter((coverage) => coverage.status !== 'Not required')
    .map((coverage) => {
      const required = coverage.requiredLimit
        ? `required ${formatCompactCurrency(coverage.requiredLimit)}`
        : 'not required'
      const provided =
        coverage.providedLimit > 0
          ? `provided ${formatCompactCurrency(coverage.providedLimit)}`
          : 'not provided'
      return `- ${coverage.label}: ${coverage.status} (${provided}; ${required})`
    })
    .join('\n')

export const buildVendorBrief = (
  vendor: Vendor,
  certificate: CertificateRecord | null,
  requirement: RequirementProfile | null,
  alerts: ComplianceAlert[] = [],
) => {
  const issues = vendor.issues.length > 0 ? vendor.issues.map((issue) => `- ${issue}`).join('\n') : '- None'
  const alertLines =
    alerts.length > 0 ? alerts.map((alert) => `- ${alert.title} (${alert.status})`).join('\n') : '- None'

  return `Vendor: ${vendor.name}
Status: ${vendor.complianceStatus}
Risk tier: ${vendor.riskTier}
Category: ${vendor.category}
Program: ${vendor.segment}
Requirement profile: ${requirement?.name ?? 'Unknown'}
Location: ${vendor.location}
Service area: ${vendor.serviceArea}
Contact: ${vendor.primaryContact}
Last activity: ${formatDateTime(vendor.lastActivityAt)}
Next review: ${vendor.nextReviewDate ? formatShortDate(vendor.nextReviewDate) : 'Not scheduled'}

Next action:
${vendor.nextAction}

Open issues:
${issues}

Certificate summary:
${certificate ? renderCoverageLines(certificate) : '- No certificate linked'}

Open alerts:
${alertLines}
`
}

export const exportVendorJson = (
  vendor: Vendor,
  certificate: CertificateRecord | null,
  documents: DocumentRecord[],
  alerts: ComplianceAlert[],
) => {
  const json = JSON.stringify(
    {
      vendor,
      certificate,
      documents,
      alerts,
    },
    null,
    2,
  )
  downloadFile(`${slugify(vendor.name)}.json`, json, 'application/json')
}

export const exportVendorsCsv = (
  vendors: Vendor[],
  requirementMap: Map<string, RequirementProfile>,
) => {
  const header = [
    'Vendor',
    'Program',
    'Status',
    'Risk tier',
    'Category',
    'Requirement profile',
    'Next review',
    'Location',
    'Next action',
  ]

  const rows = vendors.map((vendor) =>
    [
      vendor.name,
      vendor.segment,
      vendor.complianceStatus,
      vendor.riskTier,
      vendor.category,
      requirementMap.get(vendor.requirementProfileId)?.name ?? 'Unknown',
      vendor.nextReviewDate ? formatShortDate(vendor.nextReviewDate) : 'Not scheduled',
      vendor.location,
      vendor.nextAction,
    ]
      .map((value) => `"${value.replaceAll('"', '""')}"`)
      .join(','),
  )

  downloadFile(
    'vendorcoi-vendors.csv',
    [header.join(','), ...rows].join('\n'),
    'text/csv;charset=utf-8',
  )
}

export const exportDocumentsCsv = (
  documents: DocumentRecord[],
  vendorMap: Map<string, Vendor>,
) => {
  const header = ['Vendor', 'Document', 'Status', 'Uploaded', 'Expires', 'Source']
  const rows = documents.map((document) =>
    [
      vendorMap.get(document.vendorId)?.name ?? 'Unknown vendor',
      document.type,
      document.status,
      formatShortDate(document.uploadedAt),
      document.expiresAt ? formatShortDate(document.expiresAt) : 'N/A',
      document.source,
    ]
      .map((value) => `"${value.replaceAll('"', '""')}"`)
      .join(','),
  )

  downloadFile(
    'vendorcoi-documents.csv',
    [header.join(','), ...rows].join('\n'),
    'text/csv;charset=utf-8',
  )
}

const buildPrintWindow = (title: string, body: string) => {
  const printWindow = window.open('', '_blank', 'noopener,noreferrer,width=1100,height=900')

  if (!printWindow) {
    return false
  }

  printWindow.document.write(`<!doctype html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>${title}</title>
      <style>
        body {
          font-family: Arial, Helvetica, sans-serif;
          margin: 32px;
          color: #23183c;
          background: #fbf9ff;
        }
        h1, h2, h3 {
          margin: 0 0 12px;
        }
        .stamp {
          display: inline-block;
          margin-bottom: 16px;
          padding: 6px 12px;
          border: 2px solid #6b24d1;
          color: #6b24d1;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .section {
          margin: 18px 0 24px;
          padding: 18px;
          border: 1px solid #d8ccef;
          border-radius: 16px;
          background: #ffffff;
        }
        table {
          width: 100%;
          border-collapse: collapse;
        }
        td, th {
          border: 1px solid #d8ccef;
          padding: 10px;
          text-align: left;
          vertical-align: top;
        }
        ul {
          margin: 0;
          padding-left: 18px;
        }
        pre {
          white-space: pre-wrap;
          font-family: Consolas, Menlo, monospace;
          font-size: 12px;
        }
      </style>
    </head>
    <body>${body}</body>
  </html>`)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
  return true
}

export const printVendorReport = (
  vendor: Vendor,
  certificate: CertificateRecord | null,
  requirement: RequirementProfile | null,
  alerts: ComplianceAlert[],
) => {
  const alertList =
    alerts.length > 0
      ? alerts.map((alert) => `<li>${alert.title} (${alert.status})</li>`).join('')
      : '<li>No open alerts</li>'
  const issueList =
    vendor.issues.length > 0
      ? vendor.issues.map((issue) => `<li>${issue}</li>`).join('')
      : '<li>No open issues</li>'
  const coverageTable = certificate
    ? certificate.coverageResults
        .filter((coverage) => coverage.status !== 'Not required')
        .map(
          (coverage) =>
            `<tr><th>${coverage.label}</th><td>${coverage.status}</td><td>${coverage.providedLimit > 0 ? formatCompactCurrency(coverage.providedLimit) : 'Not provided'}</td><td>${coverage.requiredLimit > 0 ? formatCompactCurrency(coverage.requiredLimit) : 'N/A'}</td></tr>`,
        )
        .join('')
    : '<tr><th colspan="4">No certificate linked</th></tr>'

  return buildPrintWindow(
    `${vendor.name} vendor packet`,
    `<div class="stamp">Vendor packet</div>
    <h1>${vendor.name}</h1>
    <div class="section">
      <table>
        <tbody>
          <tr><th>Status</th><td>${vendor.complianceStatus}</td></tr>
          <tr><th>Risk tier</th><td>${vendor.riskTier}</td></tr>
          <tr><th>Requirement profile</th><td>${requirement?.name ?? 'Unknown'}</td></tr>
          <tr><th>Next review</th><td>${vendor.nextReviewDate ? formatLongDate(vendor.nextReviewDate) : 'Not scheduled'}</td></tr>
          <tr><th>Contact</th><td>${vendor.primaryContact}</td></tr>
          <tr><th>Location</th><td>${vendor.location}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="section">
      <h2>Next action</h2>
      <p>${vendor.nextAction}</p>
      <h2>Open issues</h2>
      <ul>${issueList}</ul>
    </div>
    <div class="section">
      <h2>Coverage review</h2>
      <table>
        <thead>
          <tr><th>Coverage</th><th>Status</th><th>Provided</th><th>Required</th></tr>
        </thead>
        <tbody>${coverageTable}</tbody>
      </table>
    </div>
    <div class="section">
      <h2>Open alerts</h2>
      <ul>${alertList}</ul>
    </div>`,
  )
}

export const printRequirementGuide = (profile: RequirementProfile) => {
  const coverageRows = profile.requiredCoverages
    .map(
      (coverage) =>
        `<tr><th>${coverage.label}</th><td>${formatCompactCurrency(coverage.minLimit)}</td></tr>`,
    )
    .join('')
  const endorsements =
    profile.endorsements.length > 0
      ? profile.endorsements.map((endorsement) => `<li>${endorsement}</li>`).join('')
      : '<li>No endorsements configured</li>'

  return buildPrintWindow(
    `${profile.name} requirement guide`,
    `<div class="stamp">Requirement guide</div>
    <h1>${profile.name}</h1>
    <div class="section">
      <p>${profile.summary}</p>
      <table>
        <tbody>${coverageRows}</tbody>
      </table>
    </div>
    <div class="section">
      <h2>Required endorsements</h2>
      <ul>${endorsements}</ul>
    </div>`,
  )
}

export const printPricingSnapshot = (plans: PricingPlan[]) => {
  const cards = plans
    .map(
      (plan) => `<div class="section">
        <h2>${plan.name}</h2>
        <p><strong>${plan.monthlyPrice ? `$${plan.monthlyPrice}/month` : 'Custom pricing'}</strong></p>
        <p>${plan.limit}</p>
        <ul>${plan.features.map((feature) => `<li>${feature}</li>`).join('')}</ul>
      </div>`,
    )
    .join('')

  return buildPrintWindow(
    'VendorCOI Tracker pricing',
    `<div class="stamp">Pricing snapshot</div><h1>VendorCOI Tracker pricing</h1>${cards}`,
  )
}

export const printResourceGuide = (title: string, body: string) =>
  buildPrintWindow(
    title,
    `<div class="stamp">Resource guide</div><h1>${title}</h1><div class="section"><pre>${body}</pre></div>`,
  )

export const buildPortfolioSummary = (
  vendors: Vendor[],
  documents: DocumentRecord[],
  alerts: ComplianceAlert[],
) => {
  const vendorsByStatus = [
    `Approved: ${vendors.filter((vendor) => vendor.complianceStatus === 'Compliant').length}`,
    `Watch: ${vendors.filter((vendor) => vendor.complianceStatus === 'Watch').length}`,
    `Blocked: ${vendors.filter((vendor) => vendor.complianceStatus === 'Blocked').length}`,
  ].join('\n')

  return `VendorCOI Tracker portfolio summary

Vendor counts
${vendorsByStatus}

Documents in queue
${documents.length}

Open alerts
${alerts.length}
`
}
