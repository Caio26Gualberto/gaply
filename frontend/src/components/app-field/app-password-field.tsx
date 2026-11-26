import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppTextField } from './app-text-field'
import type { AppTextFieldProps } from './app-text-field'

type AppPasswordFieldProps = Omit<AppTextFieldProps, 'type' | 'trailing'>

export function AppPasswordField(props: AppPasswordFieldProps) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)

  const ToggleIcon = visible ? EyeOff : Eye

  return (
    <AppTextField
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          aria-label={visible ? t('field.hidePassword') : t('field.showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
          className="grid size-7 place-items-center rounded-sm text-muted-foreground hover:text-foreground"
        >
          <ToggleIcon className="size-4" />
        </button>
      }
      {...props}
    />
  )
}
