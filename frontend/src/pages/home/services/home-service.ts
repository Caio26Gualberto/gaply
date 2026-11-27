import { apiGet } from '../../../api/base-service'
import type { Region } from '../../../components/app-riot-id-search'

export type FreeRotationDto = {
  champions: { championKey: string; championName: string }[]
}

export function getFreeRotation(region: Region) {
  return apiGet<FreeRotationDto>(`/api/champions/${region}/rotation`, undefined, { toastError: false })
}
