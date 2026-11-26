import { Box, LayoutDashboard } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Permissions } from '../auth/permissions'
import type { Permission } from '../auth/permissions'
import { changePasswordPath } from '../auth/routes'
import { DashboardPage } from '../pages/dashboard'
import { ItemsPage } from '../pages/items'
import { PerfilPage } from '../pages/perfil'
import { TrocarSenhaPage } from '../pages/trocar-senha'

export type NavLeaf = {
  path: string
  labelKey: string
  icon: LucideIcon
  element: ReactNode
  permission?: Permission
  subRoutes?: string[]
}

export type NavSection = {
  id: string
  labelKey: string
  permission: Permission
  icon: LucideIcon
  standalone?: boolean
  items: NavLeaf[]
}

export const navSections: NavSection[] = [
  {
    id: 'overview',
    labelKey: 'nav.dashboard',
    permission: Permissions.adminAccess,
    icon: LayoutDashboard,
    standalone: true,
    items: [
      { path: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, element: <DashboardPage /> },
    ],
  },
  {
    id: 'items',
    labelKey: 'items:section',
    permission: Permissions.itemsView,
    icon: Box,
    standalone: true,
    items: [
      { path: '/items', labelKey: 'items:list.title', icon: Box, element: <ItemsPage /> },
    ],
  },
]

export const hiddenRoutes: { path: string; permission?: Permission; element: ReactNode }[] = [
  { path: changePasswordPath, permission: Permissions.adminAccess, element: <TrocarSenhaPage /> },
  { path: '/perfil', permission: Permissions.adminAccess, element: <PerfilPage /> },
]
