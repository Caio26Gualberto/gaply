import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '../../lib/utils'
import { AppButton } from '../app-button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog'

type AppDialogSize = 'sm' | 'md' | 'lg'

const sizeClassName: Record<AppDialogSize, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
}

type AppDialogProps = {
  opened: boolean
  onClose: () => void
  title: string
  children: ReactNode
  onSubmit?: () => void
  submitLabel?: string
  cancelLabel?: string
  submitDisabled?: boolean
  loading?: boolean
  size?: AppDialogSize
}

export function AppDialog({
  opened,
  onClose,
  title,
  children,
  onSubmit,
  submitLabel,
  cancelLabel,
  submitDisabled = false,
  loading = false,
  size = 'md',
}: AppDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog open={opened} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className={cn(sizeClassName[size])}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4">{children}</div>

        {onSubmit && (
          <DialogFooter>
            <AppButton intent="neutral" onClick={onClose} disabled={loading}>
              {cancelLabel ?? t('actions.cancel')}
            </AppButton>
            <AppButton onClick={onSubmit} loading={loading} disabled={submitDisabled}>
              {submitLabel ?? t('actions.save')}
            </AppButton>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
