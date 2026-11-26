import { apiGet, apiPost } from '../api/base-service'
import type { AdminProfileDto, LoginResponseDto } from '../api/types'

export type RoleRef = {
  id: number
  name: string
}

export type MyAccess = {
  roles: RoleRef[]
  rolePermissions: string[]
  userPermissions: string[]
  effectivePermissions: string[]
}

export function login(email: string, password: string) {
  return apiPost<LoginResponseDto>('/api/auth/login', { email, password })
}

export function logout() {
  return apiPost<boolean>('/api/auth/logout', undefined, { toastError: false })
}

export function fetchMe() {
  return apiGet<AdminProfileDto>('/api/profile', undefined, { toastError: false })
}

export function fetchMyAccess() {
  return apiGet<MyAccess>('/api/admin/authorization/me', undefined, { toastError: false })
}
