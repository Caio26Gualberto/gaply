import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router-dom'

import { adminHomePath } from '../../auth/routes'
import { useAuth } from '../../auth/use-auth'
import { AppButton } from '../../components/app-button'
import { AppPasswordField } from '../../components/app-field'
import { Card } from '../../components/ui/card'
import { setInitialPassword } from './services/initial-password-service'

type InitialPasswordValues = {
  newPassword: string
  confirmPassword: string
}

export function DefinirSenhaPage() {
  const { t } = useTranslation(['definir-senha', 'common'])
  const navigate = useNavigate()
  const { user, refreshUser } = useAuth()
  const [loading, setLoading] = useState(false)

  const form = useForm<InitialPasswordValues>({
    defaultValues: { newPassword: '', confirmPassword: '' },
  })
  const errors = form.formState.errors

  if (user && !user.isNeededChangePassword) {
    return <Navigate to={adminHomePath} replace />
  }

  async function submit(newPassword: string) {
    setLoading(true)
    try {
      await setInitialPassword(newPassword)
      await refreshUser()
      navigate(adminHomePath, { replace: true })
    } catch {
      form.reset()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Card className="w-[420px] max-w-full gap-6 p-8">
        <div className="grid gap-1">
          <span className="text-sm font-bold text-primary uppercase">{t('common:appName')}</span>
          <h3>{t('definir-senha:title')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('definir-senha:subtitle', { name: user?.name ?? '' })}
          </p>
        </div>

        <form
          noValidate
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => void submit(values.newPassword))}
        >
          <AppPasswordField
            label={t('definir-senha:newPassword')}
            autoComplete="new-password"
            autoFocus
            error={errors.newPassword?.message}
            {...form.register('newPassword', {
              validate: (value) => value.length >= 6 || t('common:validation.passwordTooShort'),
            })}
          />
          <AppPasswordField
            label={t('definir-senha:confirmPassword')}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...form.register('confirmPassword', {
              validate: (value, values) => value === values.newPassword || t('definir-senha:mismatch'),
            })}
          />
          <AppButton type="submit" loading={loading} fullWidth className="mt-1">
            {t('definir-senha:submit')}
          </AppButton>
        </form>
      </Card>
    </div>
  )
}
