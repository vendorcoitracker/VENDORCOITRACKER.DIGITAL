import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
}

const Modal = ({ open, title, description, onClose, children }: ModalProps) => {
  useEffect(() => {
    if (!open) {
      return
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleEscape)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleEscape)
    }
  }, [onClose, open])

  if (!open) {
    return null
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(8,10,12,0.72)] p-4 backdrop-blur-md"
      role="presentation"
      onClick={onClose}
    >
      <div
        aria-modal="true"
        aria-labelledby="modal-title"
        className="panel w-full max-w-2xl p-6"
        role="dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="eyebrow">Mock action</p>
            <h2 className="text-4xl text-[var(--paper)]" id="modal-title">
              {title}
            </h2>
            {description ? (
              <p className="muted-copy max-w-2xl text-sm">{description}</p>
            ) : null}
          </div>
          <button
            aria-label="Close modal"
            className="btn-ghost h-11 w-11 shrink-0 rounded-full px-0"
            type="button"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default Modal
