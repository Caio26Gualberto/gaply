import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import type { Permission } from './permissions'
import { adminHomePath, initialPasswordPath, loginPath } from './routes'
import { useAuth } from './use-auth'

type RequireAuthProps = {
  children: ReactNode
  permission?: Permission
}

export function RequireAuth({ children, permission }: RequireAuthProps) {
  const { status, access, user } = useAuth()
  const location = useLocation()

  if (status === 'unknown') {
    return (
      <div className="grid h-screen place-items-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (status !== 'authenticated') {
    return <Navigate to={loginPath} replace />
  }

  if (user?.isNeededChangePassword && location.pathname !== initialPasswordPath) {
    return <Navigate to={initialPasswordPath} replace />
  }

  if (permission && !(access?.effectivePermissions.includes(permission) ?? false)) {
    return <Navigate to={adminHomePath} replace />
  }

  return <>{children}</>
}
