import type { ReactNode } from 'react'

import { cn } from '../../../lib/utils'

type TabBarProps<T extends string> = {
  label: string
  value: T
  tabs: { value: T; label: string }[]
  onChange: (value: T) => void
  idPrefix: string
  trailing?: ReactNode
  size?: 'md' | 'sm'
}

export function TabBar<T extends string>({ label, value, tabs, onChange, idPrefix, trailing, size = 'md' }: TabBarProps<T>) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b">
      <div role="tablist" aria-label={label} className="flex gap-1">
        {tabs.map((tab) => {
          const selected = tab.value === value
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${tab.value}`}
              aria-selected={selected}
              aria-controls={`${idPrefix}-panel-${tab.value}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.value)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
                const index = tabs.findIndex((item) => item.value === value)
                const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
                onChange(next.value)
                document.getElementById(`${idPrefix}-tab-${next.value}`)?.focus()
              }}
              className={cn(
                'border-b-2 font-display font-semibold tracking-[0.06em] uppercase outline-none transition-colors focus-visible:bg-accent motion-reduce:transition-none',
                size === 'md' ? 'min-h-12 px-5 text-[15px]' : 'min-h-11 px-4 text-sm',
                selected ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {trailing}
    </div>
  )
}
