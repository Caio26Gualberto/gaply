import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { changePasswordPath } from '../../auth/routes'
import { AppButton } from '../../components/app-button'
import { AppPageHeader } from '../../components/app-page-header'
import { Card } from '../../components/ui/card'
import { ProfileForm } from './components/profile-form'

export function PerfilPage() {
  const { t } = useTranslation(['perfil', 'trocar-senha'])
  const navigate = useNavigate()

  return (
    <div>
      <AppPageHeader
        title={t('perfil:title')}
        description={t('perfil:description')}
        actions={
          <AppButton intent="neutral" onClick={() => void navigate(changePasswordPath)}>
            {t('trocar-senha:title')}
          </AppButton>
        }
      />
      <Card className="p-6 shadow-none">
        <ProfileForm />
      </Card>
    </div>
  )
}
