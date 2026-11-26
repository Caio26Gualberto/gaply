import { apiPost } from '../../../api/base-service'
import { tokenStorage } from '../../../api/token-storage'
import type { TokensDto } from '../../../api/types'

export async function setInitialPassword(newPassword: string) {
  const tokens = await apiPost<TokensDto>(
    '/api/profile/set-initial-password',
    { newPassword },
    { toastSuccess: true },
  )

  if (tokens?.token) {
    tokenStorage.saveTokens(tokens.token, tokens.refreshToken)
  }

  return tokens
}
