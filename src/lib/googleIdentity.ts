export interface GoogleAccount {
  id: string
  email: string
  name?: string
  picture?: string
  source: 'chrome' | 'google'
}

export const hasChromeIdentity = () => typeof chrome !== 'undefined' && !!chrome.runtime?.id && typeof chrome.identity?.getProfileUserInfo === 'function'
export const hasGoogleOAuth = () => hasChromeIdentity() && !!chrome.runtime.getManifest().oauth2?.client_id
export const PROFILE_ENABLED_KEY = 'googleProfileEnabled'

export async function readChromeAccount(): Promise<GoogleAccount | null> {
  if (!hasChromeIdentity()) return null
  const profile = await chrome.identity.getProfileUserInfo({ accountStatus: 'ANY' })
  return profile.email ? { id: profile.id, email: profile.email, source: 'chrome' } : null
}

export function safeProfilePicture(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && url.hostname.endsWith('.googleusercontent.com') && !url.username && !url.password) return url.href
  } catch { /* A missing or invalid photo falls back to an initial. */ }
  return undefined
}

export function parseGoogleProfile(value: unknown): GoogleAccount {
  if (!value || typeof value !== 'object') throw new Error('Invalid Google profile')
  const profile = value as Record<string, unknown>
  if (typeof profile.sub !== 'string' || !profile.sub || typeof profile.email !== 'string' || !profile.email.includes('@')) throw new Error('Missing Google account details')
  return {
    id: profile.sub,
    email: profile.email.slice(0, 254),
    name: typeof profile.name === 'string' ? profile.name.trim().slice(0, 80) || undefined : undefined,
    picture: safeProfilePicture(profile.picture),
    source: 'google',
  }
}

export async function requestGoogleProfile(interactive: boolean, signal: AbortSignal): Promise<GoogleAccount> {
  if (!hasGoogleOAuth()) throw new Error('Google OAuth is not configured')
  for (let attempt = 0; attempt < 2; attempt++) {
    signal.throwIfAborted()
    const { token } = await chrome.identity.getAuthToken({ interactive: interactive && attempt === 0, enableGranularPermissions: true })
    signal.throwIfAborted()
    if (!token) throw new Error('Google did not return an access token')
    const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      credentials: 'omit', cache: 'no-store',
    })
    if (response.status === 401) {
      await chrome.identity.removeCachedAuthToken({ token })
      continue
    }
    if (!response.ok) throw new Error('Google profile request failed')
    return parseGoogleProfile(await response.json())
  }
  throw new Error('Google authorization expired')
}
