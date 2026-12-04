import { afterEach, describe, expect, it, vi } from 'vitest'
import { hasGoogleOAuth, parseGoogleProfile, readChromeAccount, requestGoogleProfile, safeProfilePicture } from './googleIdentity'

const rawProfile = { sub: 'test-account', email: 'reader@example.com', name: '테스트 사용자', picture: 'https://lh3.googleusercontent.com/photo' }
function mockIdentity(configured = true) {
  const identity = {
    getProfileUserInfo: vi.fn().mockResolvedValue({ id: 'test-account', email: 'reader@example.com' }),
    getAuthToken: vi.fn().mockResolvedValue({ token: 'test-token' }),
    removeCachedAuthToken: vi.fn().mockResolvedValue(undefined),
  }
  vi.stubGlobal('chrome', { runtime: { id: 'test-extension', getManifest: () => configured ? { oauth2: { client_id: 'test.apps.googleusercontent.com' } } : {} }, identity })
  return identity
}
afterEach(() => vi.unstubAllGlobals())

describe('Chrome account without OAuth', () => {
  it('reads the primary signed-in account even when Sync is not enabled, without requesting a token', async () => {
    const identity = mockIdentity(false)
    expect(hasGoogleOAuth()).toBe(false)
    expect(await readChromeAccount()).toEqual({ id: 'test-account', email: 'reader@example.com', source: 'chrome' })
    expect(identity.getProfileUserInfo).toHaveBeenCalledWith({ accountStatus: 'ANY' })
    expect(identity.getAuthToken).not.toHaveBeenCalled()
  })
  it('returns no fabricated account in a preview or signed-out profile', async () => {
    vi.stubGlobal('chrome', undefined)
    expect(await readChromeAccount()).toBeNull()
    const identity = mockIdentity(false)
    identity.getProfileUserInfo.mockResolvedValue({ id: '', email: '' })
    expect(await readChromeAccount()).toBeNull()
  })
})
describe('optional Google profile', () => {
  it('requires account identifiers but tolerates missing names and photos', () => {
    expect(parseGoogleProfile({ sub: 'id', email: 'reader@example.com' })).toMatchObject({ email: 'reader@example.com', source: 'google', name: undefined, picture: undefined })
    expect(() => parseGoogleProfile({ name: 'No account' })).toThrow()
    expect(safeProfilePicture('https://lh3.googleusercontent.com/photo')).toBeDefined()
    for (const invalid of ['javascript:alert(1)', 'http://lh3.googleusercontent.com/photo', 'https://lh3.googleusercontent.com.evil.test/photo', 'https://token:secret@lh3.googleusercontent.com/photo']) expect(safeProfilePicture(invalid)).toBeUndefined()
  })
  it('refreshes an expired token once and only sends tokens in authorization headers', async () => {
    const identity = mockIdentity()
    identity.getAuthToken.mockResolvedValueOnce({ token: 'expired-test-token' }).mockResolvedValueOnce({ token: 'fresh-test-token' })
    const fetch = vi.fn().mockResolvedValueOnce({ status: 401 }).mockResolvedValueOnce({ status: 200, ok: true, json: async () => rawProfile })
    vi.stubGlobal('fetch', fetch)
    expect(await requestGoogleProfile(true, new AbortController().signal)).toMatchObject({ name: '테스트 사용자' })
    expect(identity.removeCachedAuthToken).toHaveBeenCalledWith({ token: 'expired-test-token' })
    expect(identity.getAuthToken.mock.calls.map(call => call[0].interactive)).toEqual([true, false])
    expect(fetch.mock.calls[1][0]).toBe('https://openidconnect.googleapis.com/v1/userinfo')
    expect(fetch.mock.calls[1][1].headers).toEqual({ Authorization: 'Bearer fresh-test-token' })
  })
  it('makes no request after a pending authorization was canceled by account refresh/unmount', async () => {
    const identity = mockIdentity()
    const request = new AbortController()
    identity.getAuthToken.mockImplementation(async () => { request.abort(); return { token: 'unused-test-token' } })
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await expect(requestGoogleProfile(true, request.signal)).rejects.toThrow()
    expect(fetch).not.toHaveBeenCalled()
  })
})
