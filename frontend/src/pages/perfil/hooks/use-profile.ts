import { useState } from 'react'

import { useAuth } from '../../../auth/use-auth'
import { updateName } from '../services/perfil-service'

export function useProfile() {
  const { user, role, refreshUser } = useAuth()
  const [saving, setSaving] = useState(false)

  async function save(name: string): Promise<boolean> {
    const trimmed = name.trim()

    if (trimmed === (user?.name ?? '')) return true

    setSaving(true)
    try {
      await updateName(trimmed)
      await refreshUser()
      return true
    } catch {
      return false
    } finally {
      setSaving(false)
    }
  }

  return { user, role, saving, save }
}
