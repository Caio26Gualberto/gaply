import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'
import { setConfirmListener } from './confirm-store'
import type { AppConfirmOptions } from './confirm-store'

export function AppConfirmHost() {
  const { t } = useTranslation()
  const [options, setOptions] = useState<AppConfirmOptions | null>(null)
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    setConfirmListener((next) => {
      setOptions(next)
      setOpened(true)
    })
    return () => setConfirmListener(null)
  }, [])

  return (
    <AlertDialog open={opened} onOpenChange={setOpened}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{options?.title ?? t('confirm.title')}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{options?.message}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{options?.cancelLabel ?? t('actions.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant={options?.danger ? 'destructive' : 'default'}
            onClick={() => void options?.onConfirm()}
          >
            {options?.confirmLabel ?? t('actions.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
