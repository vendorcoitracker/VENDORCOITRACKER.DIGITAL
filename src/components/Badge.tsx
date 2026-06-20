import type { ReactNode } from 'react'

interface BadgeProps {
  tone?: 'ready' | 'watchlist' | 'blocked' | 'paper' | 'muted' | 'amber'
  children: ReactNode
  className?: string
}

const toneClasses = {
  ready:
    'status-badge border-[rgba(34,160,112,0.22)] bg-[var(--sage-soft)] text-[#197654]',
  watchlist:
    'status-badge border-[rgba(191,122,25,0.24)] bg-[var(--amber-soft)] text-[#935d10]',
  blocked:
    'status-badge border-[rgba(193,74,104,0.24)] bg-[var(--rust-soft)] text-[#a33b57]',
  paper:
    'status-badge border-[var(--line)] bg-[rgba(255,255,255,0.82)] text-[var(--paper-ink)]',
  muted:
    'status-badge border-[var(--line)] bg-[rgba(255,255,255,0.72)] text-[var(--muted)]',
  amber:
    'status-badge border-[rgba(107,36,209,0.22)] bg-[rgba(107,36,209,0.1)] text-[#5b25b8]',
}

const Badge = ({ tone = 'muted', children, className = '' }: BadgeProps) => (
  <span className={`${toneClasses[tone]} ${className}`.trim()}>{children}</span>
)

export default Badge
