import { useTranslation } from 'react-i18next'

import { AppPageHeader } from '../../components/app-page-header'
import { Card } from '../../components/ui/card'
import { ChangePasswordForm } from './components/change-password-form'

export function TrocarSenhaPage() {
  const { t } = useTranslation(['trocar-senha'])

  return (
    <div>
      <AppPageHeader title={t('trocar-senha:title')} description={t('trocar-senha:subtitle')} />
      <Card className="max-w-[440px] p-6 shadow-none">
        <ChangePasswordForm />
      </Card>
    </div>
  )
}
