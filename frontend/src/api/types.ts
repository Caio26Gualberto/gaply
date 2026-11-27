export type ApiEnvelope<T> = {
  isSuccess: boolean
  code: string
  message: string
  data: T | null
}

export class ApiError extends Error {
  readonly code: string
  readonly backendMessage: string
  readonly data: unknown

  constructor(code: string, backendMessage = '', data: unknown = null) {
    super(code)
    this.name = 'ApiError'
    this.code = code
    this.backendMessage = backendMessage
    this.data = data
  }
}

export function retryAfterSeconds(error: unknown): number | null {
  if (!(error instanceof ApiError)) return null
  const value = (error.data as { retryAfterSeconds?: unknown } | null)?.retryAfterSeconds
  return typeof value === 'number' && value > 0 ? value : null
}

export type PagedResult<T> = {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPrevious: boolean
  hasNext: boolean
}

export function emptyPage<T>(pageSize: number): PagedResult<T> {
  return { items: [], page: 1, pageSize, totalCount: 0, totalPages: 0, hasPrevious: false, hasNext: false }
}

export type TokensDto = {
  token: string
  refreshToken: string
}

export type LoginResponseDto = {
  tokens: TokensDto | null
  isNeededChangePassword: boolean
}

export type AdminProfileDto = {
  id: number
  name: string
  email: string
  role: string | null
  isNeededChangePassword: boolean
}
