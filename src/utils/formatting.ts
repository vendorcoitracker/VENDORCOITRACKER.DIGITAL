import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns'

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const numberFormatter = new Intl.NumberFormat('en-US')

const compactNumberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

const parseDate = (value: string) => parseISO(value)

export const formatCurrency = (value: number) => currencyFormatter.format(value || 0)

export const formatCompactCurrency = (value: number) =>
  compactCurrencyFormatter.format(value || 0)

export const formatNumber = (value: number) => numberFormatter.format(value || 0)

export const formatCompactNumber = (value: number) =>
  compactNumberFormatter.format(value || 0)

export const formatPercent = (value: number) => `${Math.round(value)}%`

export const formatLatency = (value: number) => `${Math.round(value)} ms`

export const formatShortDate = (value: string) => {
  if (!value) {
    return 'No date set'
  }

  const parsed = parseDate(value)
  return isValid(parsed) ? format(parsed, 'MMM d, yyyy') : value
}

export const formatLongDate = (value: string) => {
  if (!value) {
    return 'No date set'
  }

  const parsed = parseDate(value)
  return isValid(parsed) ? format(parsed, 'EEEE, MMMM d, yyyy') : value
}

export const formatDateTime = (value: string) => {
  if (!value) {
    return 'No date set'
  }

  const parsed = parseDate(value)
  return isValid(parsed) ? format(parsed, 'MMM d, yyyy h:mm a') : value
}

export const formatRelativeTime = (value: string) => {
  if (!value) {
    return 'No date set'
  }

  const parsed = parseDate(value)
  return isValid(parsed) ? formatDistanceToNowStrict(parsed, { addSuffix: true }) : value
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const sentenceList = (values: string[]) => {
  if (values.length <= 1) {
    return values[0] ?? ''
  }

  if (values.length === 2) {
    return `${values[0]} and ${values[1]}`
  }

  return `${values.slice(0, -1).join(', ')}, and ${values.at(-1)}`
}

export const truncateText = (value: string, maxLength: number) => {
  if (value.length <= maxLength) {
    return value
  }

  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`
}
