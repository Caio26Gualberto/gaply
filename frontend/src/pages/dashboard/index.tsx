import { useTranslation } from 'react-i18next'

import { useAuth } from '../../auth/use-auth'
import { AppPageHeader } from '../../components/app-page-header'
import { Card } from '../../components/ui/card'

export function DashboardPage() {
  const { t } = useTranslation(['dashboard'])
  const { user } = useAuth()

  return (
    <>
      <AppPageHeader title={t('dashboard:title')} description={t('dashboard:description')} />
      <Card className="gap-2 p-6 shadow-none">
        <p className="font-semibold">{t('dashboard:welcome', { name: user?.name ?? '' })}</p>
        <p className="text-sm text-muted-foreground">{t('dashboard:hint')}</p>
      </Card>
    </>
  )
}
