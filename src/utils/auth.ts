import type { AuthSession, AuthUser } from '../types'

const AUTH_USERS_KEY = 'vendorcoi-tracker:auth-users'
const AUTH_SESSION_KEY = 'vendorcoi-tracker:auth-session'
export const AUTH_CHANGE_EVENT = 'vendorcoi-auth-change'

const normalizeEmail = (email: string) => email.trim().toLowerCase()

const readStorageJson = <T,>(storage: Storage, key: string, fallback: T): T => {
  try {
    const rawValue = storage.getItem(key)
    return rawValue ? (JSON.parse(rawValue) as T) : fallback
  } catch {
    return fallback
  }
}

const writeStorageJson = <T,>(storage: Storage, key: string, value: T) => {
  storage.setItem(key, JSON.stringify(value))
}

const dispatchAuthChange = () => {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export const getStoredUsers = (): AuthUser[] => {
  if (typeof window === 'undefined') {
    return []
  }

  return readStorageJson<AuthUser[]>(window.localStorage, AUTH_USERS_KEY, [])
}

const persistUsers = (users: AuthUser[]) => {
  writeStorageJson(window.localStorage, AUTH_USERS_KEY, users)
  dispatchAuthChange()
}

export const findUserByEmail = (email: string) =>
  getStoredUsers().find((user) => user.email === normalizeEmail(email)) ?? null

export const getAuthSession = (): AuthSession | null => {
  if (typeof window === 'undefined') {
    return null
  }

  return readStorageJson<AuthSession | null>(window.sessionStorage, AUTH_SESSION_KEY, null)
}

const persistSession = (session: AuthSession | null) => {
  if (session) {
    writeStorageJson(window.sessionStorage, AUTH_SESSION_KEY, session)
  } else {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY)
  }

  dispatchAuthChange()
}

const toSession = (user: AuthUser): AuthSession => ({
  id: user.id,
  name: user.name,
  email: user.email,
  company: user.company,
  workspaceName: user.workspaceName,
  planId: user.planId,
  portfolioSize: user.portfolioSize,
  activeVendorCount: user.activeVendorCount,
  teamSize: user.teamSize,
  signedInAt: new Date().toISOString(),
})

export const signInLocalUser = (email: string, password: string) => {
  const user = findUserByEmail(email)

  if (!user) {
    return {
      ok: false as const,
      reason: 'not_found' as const,
      message:
        'No VendorCOI Tracker workspace is attached to that email yet. Create the workspace or continue with Google.',
    }
  }

  if (user.password !== password) {
    return {
      ok: false as const,
      reason: 'invalid_password' as const,
      message: 'Password did not match the saved workspace account.',
    }
  }

  const session = toSession(user)
  persistSession(session)

  return {
    ok: true as const,
    session,
    user,
    message: `Welcome back, ${user.name}. Opening ${user.workspaceName}.`,
  }
}

export const signUpLocalUser = ({
  name,
  email,
  company,
  workspaceName,
  planId,
  portfolioSize,
  activeVendorCount,
  teamSize,
  password,
}: Pick<
  AuthUser,
  | 'name'
  | 'email'
  | 'company'
  | 'workspaceName'
  | 'planId'
  | 'portfolioSize'
  | 'activeVendorCount'
  | 'teamSize'
  | 'password'
>) => {
  const existingUser = findUserByEmail(email)

  if (existingUser) {
    return {
      ok: false as const,
      reason: 'exists' as const,
      message: 'A workspace already exists for this email. Sign in instead.',
    }
  }

  const user: AuthUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalizeEmail(email),
    company: company.trim(),
    workspaceName: workspaceName.trim(),
    planId,
    portfolioSize: portfolioSize.trim(),
    activeVendorCount: activeVendorCount.trim(),
    teamSize: teamSize.trim(),
    password,
    createdAt: new Date().toISOString(),
  }

  persistUsers([user, ...getStoredUsers()])
  const session = toSession(user)
  persistSession(session)

  return {
    ok: true as const,
    session,
    user,
    message: `Workspace created for ${user.company}. Opening ${user.workspaceName}.`,
  }
}

export const signOutLocalUser = () => {
  if (typeof window === 'undefined') {
    return
  }

  persistSession(null)
}

export const openGoogleAccounts = () => {
  const googleUrl =
    'https://accounts.google.com/signin/v2/identifier?continue=https%3A%2F%2Fmyaccount.google.com%2F&flowName=GlifWebSignIn&flowEntry=ServiceLogin'

  const popup = window.open(googleUrl, '_blank', 'noopener,noreferrer')
  return Boolean(popup)
}

export const requestPasswordReset = (email: string) => {
  const user = findUserByEmail(email)

  if (!user) {
    return {
      ok: false as const,
      message:
        'No workspace exists for that email yet. Create the workspace first before requesting a reset.',
    }
  }

  return {
    ok: true as const,
    message:
      'Password reset email delivery is not wired in this local build yet. Use the saved password or continue with Google.',
  }
}
