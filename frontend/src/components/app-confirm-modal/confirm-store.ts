import type { ReactNode } from 'react'

export type AppConfirmOptions = {
  title?: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void | Promise<void>
}

type ConfirmListener = (options: AppConfirmOptions) => void

let currentListener: ConfirmListener | null = null

export function setConfirmListener(listener: ConfirmListener | null) {
  currentListener = listener
}

export function requestConfirm(options: AppConfirmOptions) {
  currentListener?.(options)
}
