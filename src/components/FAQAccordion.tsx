import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import type { FAQItem } from '../types'

const FAQAccordion = ({ items }: { items: FAQItem[] }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const open = openIndex === index

        return (
          <article className="panel-soft overflow-hidden" key={item.question}>
            <button
              aria-expanded={open}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              type="button"
              onClick={() => setOpenIndex(open ? null : index)}
            >
              <span className="text-lg font-semibold text-[var(--paper)]">
                {item.question}
              </span>
              <span className="text-[var(--amber)]">{open ? <Minus /> : <Plus />}</span>
            </button>
            {open ? (
              <div className="border-t border-[var(--line)] px-5 py-4">
                <p className="muted-copy">{item.answer}</p>
              </div>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}

export default FAQAccordion
