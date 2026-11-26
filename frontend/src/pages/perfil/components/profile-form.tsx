import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { AppButton } from '../../../components/app-button'
import { AppTextField } from '../../../components/app-field'
import { useProfile } from '../hooks/use-profile'

type ProfileValues = {
  name: string
}

export function ProfileForm() {
  const { t } = useTranslation(['perfil', 'common'])
  const { user, role, saving, save } = useProfile()

  const form = useForm<ProfileValues>({ defaultValues: { name: user?.name ?? '' } })
  const errors = form.formState.errors

  async function handleSubmit(values: ProfileValues) {
    const ok = await save(values.name)
    if (ok) form.setValue('name', values.name.trim())
  }

  return (
    <form
      noValidate
      className="grid max-w-[480px] gap-6"
      onSubmit={form.handleSubmit((values) => void handleSubmit(values))}
    >
      <AppTextField
        label={t('perfil:nameLabel')}
        placeholder={t('perfil:namePlaceholder')}
        error={errors.name?.message}
        {...form.register('name', {
          validate: (value) => {
            const length = value.trim().length
            return (length >= 2 && length <= 100) || t('perfil:validation.nameLength')
          },
        })}
      />

      <AppTextField label={t('perfil:emailLabel')} value={user?.email ?? ''} disabled readOnly />
      <AppTextField
        label={t('perfil:roleLabel')}
        value={t(`common:roles.${role}`, { defaultValue: role ?? '' })}
        disabled
        readOnly
      />

      <div className="flex justify-end">
        <AppButton type="submit" loading={saving}>
          {t('common:actions.save')}
        </AppButton>
      </div>
    </form>
  )
}
