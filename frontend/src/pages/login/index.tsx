import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'

import { adminHomePath } from '../../auth/routes'
import { useAuth } from '../../auth/use-auth'
import { Card } from '../../components/ui/card'
import { LoginForm } from './components/login-form'

export function LoginPage() {
  const { t } = useTranslation(['login', 'common'])
  const { status } = useAuth()

  if (status === 'authenticated') {
    return <Navigate to={adminHomePath} replace />
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Card className="w-[400px] max-w-full gap-6 p-8">
        <div className="grid gap-1">
          <span className="text-sm font-bold text-primary uppercase">{t('common:appName')}</span>
          <h3>{t('login:title')}</h3>
          <p className="text-sm text-muted-foreground">{t('login:subtitle')}</p>
        </div>

        <LoginForm />
      </Card>
    </div>
  )
}
