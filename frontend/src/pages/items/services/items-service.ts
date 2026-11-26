import { apiDelete, apiGet, apiPost } from '../../../api/base-service'
import type { PagedResult } from '../../../api/types'

const base = '/api/admin/items'

export type ItemDto = {
  id: number
  userId: number
  ownerName: string | null
  name: string
  description: string | null
  status: number
  expiresAt: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string | null
}

export type ItemListQuery = {
  page?: number
  pageSize?: number
  search?: string
  status?: number
  from?: string
  to?: string
}

export function getItems(query: ItemListQuery = {}) {
  return apiGet<PagedResult<ItemDto>>(base, query)
}

export function getItem(id: number) {
  return apiGet<ItemDto>(`${base}/${id}`)
}

export function archiveItem(id: number) {
  return apiPost<boolean>(`${base}/${id}/archive`, undefined, { toastSuccess: true })
}

export function deleteItem(id: number) {
  return apiDelete<boolean>(`${base}/${id}`, { toastSuccess: true })
}
