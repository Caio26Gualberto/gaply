import { Navigate, useParams } from 'react-router-dom'

import { isRegion } from '../components/app-riot-id-search'
import { homePath, liveGamePath, playerPath } from './site-routes'

export function LegacyPlayerRedirect({ live = false }: { live?: boolean }) {
  const { region, gameName, tagLine } = useParams()
  if (!isRegion(region) || !gameName || !tagLine) return <Navigate to={homePath} replace />
  const player = { region, gameName, tagLine }
  return <Navigate to={live ? liveGamePath(player) : playerPath(player)} replace />
}
