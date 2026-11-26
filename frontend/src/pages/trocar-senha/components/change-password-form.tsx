import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../../../auth/use-auth'
import { AppButton } from '../../../components/app-button'
import { AppPasswordField } from '../../../components/app-field'
import { changePassword } from '../services/change-password-service'

type ChangePasswordValues = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export function ChangePasswordForm() {
  const { t } = useTranslation(['trocar-senha', 'common'])
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const [loading, setLoading] = useState(false)

  const form = useForm<ChangePasswordValues>({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })
  const errors = form.formState.errors

  async function submit(currentPassword: string, newPassword: string) {
    setLoading(true)
    try {
      await changePassword(currentPassword, newPassword)
      await refreshUser()
      navigate('/perfil', { replace: true })
    } catch {
      form.setValue('currentPassword', '')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) => void submit(values.currentPassword, values.newPassword))}
    >
      <AppPasswordField
        label={t('trocar-senha:currentPassword')}
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register('currentPassword', {
          validate: (value) => value.length >= 6 || t('common:validation.passwordTooShort'),
        })}
      />
      <AppPasswordField
        label={t('trocar-senha:newPassword')}
        autoComplete="new-password"
        error={errors.newPassword?.message}
        {...form.register('newPassword', {
          validate: (value, values) => {
            if (value.length < 6) return t('common:validation.passwordTooShort')
            if (value === values.currentPassword) return t('trocar-senha:sameAsCurrent')
            return true
          },
        })}
      />
      <AppPasswordField
        label={t('trocar-senha:confirmPassword')}
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...form.register('confirmPassword', {
          validate: (value, values) => value === values.newPassword || t('trocar-senha:mismatch'),
        })}
      />
      <AppButton type="submit" loading={loading} fullWidth className="mt-1">
        {t('trocar-senha:submit')}
      </AppButton>
    </form>
  )
}
