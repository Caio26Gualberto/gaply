import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { AppButton } from '../../../components/app-button'
import { AppPasswordField, AppTextField } from '../../../components/app-field'
import { useLogin } from '../hooks/use-login'

type LoginValues = {
  email: string
  password: string
}

export function LoginForm() {
  const { t } = useTranslation(['login', 'common'])
  const { loading, submit } = useLogin()

  const form = useForm<LoginValues>({ defaultValues: { email: '', password: '' } })
  const errors = form.formState.errors

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) => void submit(values.email, values.password))}
    >
      <AppTextField
        type="email"
        label={t('login:emailLabel')}
        placeholder={t('login:emailPlaceholder')}
        autoComplete="email"
        error={errors.email?.message}
        {...form.register('email', {
          validate: (value) => /^\S+@\S+\.\S+$/.test(value) || t('common:validation.invalidEmail'),
        })}
      />
      <AppPasswordField
        label={t('login:passwordLabel')}
        placeholder={t('login:passwordPlaceholder')}
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register('password', {
          validate: (value) => value.length >= 6 || t('common:validation.passwordTooShort'),
        })}
      />
      <AppButton type="submit" loading={loading} fullWidth className="mt-1">
        {t('login:submit')}
      </AppButton>
    </form>
  )
}
