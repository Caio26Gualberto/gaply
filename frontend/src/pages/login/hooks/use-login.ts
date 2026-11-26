import { useState } from 'react'

import { useAuth } from '../../../auth/use-auth'

export function useLogin() {
  const { login } = useAuth()
  const [loading, setLoading] = useState(false)

  async function submit(email: string, password: string) {
    setLoading(true)
    try {
      await login(email, password)
    } catch {
      setLoading(false)
      return false
    }
    setLoading(false)
    return true
  }

  return { loading, submit }
}
