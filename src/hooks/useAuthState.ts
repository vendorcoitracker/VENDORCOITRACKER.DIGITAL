import { useEffect, useState } from 'react'
import type { AuthSession } from '../types'
import { AUTH_CHANGE_EVENT, getAuthSession } from '../utils/auth'

export const useAuthState = () => {
  const [session, setSession] = useState<AuthSession | null>(() => getAuthSession())

  useEffect(() => {
    const syncSession = () => {
      setSession(getAuthSession())
    }

    syncSession()
    window.addEventListener('storage', syncSession)
    window.addEventListener(AUTH_CHANGE_EVENT, syncSession)

    return () => {
      window.removeEventListener('storage', syncSession)
      window.removeEventListener(AUTH_CHANGE_EVENT, syncSession)
    }
  }, [])

  return session
}
