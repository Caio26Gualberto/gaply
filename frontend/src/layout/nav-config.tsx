import { Box, LayoutDashboard } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Permissions } from '../auth/permissions'
import type { Permission } from '../auth/permissions'
import { adminHomePath, changePasswordPath } from '../auth/routes'
import { AoVivoPage } from '../pages/ao-vivo'
import { HomePage } from '../pages/home'
import { ItemJogoPage } from '../pages/item-jogo'
import { JogadorPage } from '../pages/jogador'
import { RankingPage } from '../pages/ranking'
import { StatusPage } from '../pages/status'
import { LegacyPlayerRedirect } from './legacy-player-redirect'
import {
  homePath,
  itemRoutePattern,
  legacyLiveGameRoutePattern,
  legacyPlayerRoutePattern,
  liveGameRoutePattern,
  playerRoutePattern,
  rankingRoot,
  rankingRoutePattern,
  serverStatusRoot,
  serverStatusRoutePattern,
} from './site-routes'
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
      { path: adminHomePath, labelKey: 'nav.dashboard', icon: LayoutDashboard, element: <DashboardPage /> },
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

export const publicRoutes: { path: string; element: ReactNode }[] = [
  { path: homePath, element: <HomePage /> },
  { path: playerRoutePattern, element: <JogadorPage /> },
  { path: liveGameRoutePattern, element: <AoVivoPage /> },
  { path: legacyPlayerRoutePattern, element: <LegacyPlayerRedirect /> },
  { path: legacyLiveGameRoutePattern, element: <LegacyPlayerRedirect live /> },
  { path: rankingRoot, element: <RankingPage /> },
  { path: rankingRoutePattern, element: <RankingPage /> },
  { path: serverStatusRoot, element: <StatusPage /> },
  { path: serverStatusRoutePattern, element: <StatusPage /> },
  { path: itemRoutePattern, element: <ItemJogoPage /> },
]

export const hiddenRoutes:{ path: string; permission?: Permission; element: ReactNode }[] = [
  { path: changePasswordPath, permission: Permissions.adminAccess, element: <TrocarSenhaPage /> },
  { path: '/perfil', permission: Permissions.adminAccess, element: <PerfilPage /> },
]
