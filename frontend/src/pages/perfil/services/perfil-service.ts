import { apiPatch } from '../../../api/base-service'
import type { AdminProfileDto } from '../../../api/types'

export function updateName(name: string) {
  return apiPatch<AdminProfileDto>('/api/profile/name', { name }, { toastSuccess: true })
}
