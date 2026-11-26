import type { ReactNode } from 'react'

type AppPageHeaderProps = {
  title: string
  description?: string
  actions?: ReactNode
}

export function AppPageHeader({ title, description, actions }: AppPageHeaderProps) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="grid gap-1">
        <h2>{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}
