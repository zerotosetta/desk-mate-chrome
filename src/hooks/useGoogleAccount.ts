import { useCallback, useEffect, useRef, useState } from 'react'
import { hasChromeIdentity, hasGoogleOAuth, PROFILE_ENABLED_KEY, readChromeAccount, requestGoogleProfile } from '../lib/googleIdentity'
import type { GoogleAccount } from '../lib/googleIdentity'
import { storage } from '../lib/storage'

interface AccountState { account: GoogleAccount | null; ready: boolean; busy: boolean; profileEnabled: boolean; error: string | null }

export function useGoogleAccount() {
  const [state, setState] = useState<AccountState>({ account: null, ready: false, busy: false, profileEnabled: false, error: null })
  const sequence = useRef(0)
  const controller = useRef<AbortController | null>(null)
  const interactive = useRef(false)
  const available = hasChromeIdentity()
  const configured = hasGoogleOAuth()
  const cancelRequests = useCallback(() => { ++sequence.current; controller.current?.abort() }, [])

  const refresh = useCallback(async () => {
    if (interactive.current) return
    const version = ++sequence.current
    controller.current?.abort()
    const request = new AbortController()
    controller.current = request
    try {
      const account = await readChromeAccount()
      const enabled = configured && await storage.get<boolean>(PROFILE_ENABLED_KEY).catch(() => false) === true
      if (sequence.current !== version) return
      // Clear stale photos immediately when the Chrome account changes/signs out.
      setState({ account, ready: true, busy: false, profileEnabled: enabled, error: null })
      if (enabled) {
        try {
          const profile = await requestGoogleProfile(false, request.signal)
          if (sequence.current === version) setState(previous => ({ ...previous, account: profile }))
        } catch {
          if (sequence.current === version) setState(previous => ({ ...previous, error: '이름과 사진을 가져오지 못했어요. Google 프로필을 다시 연결해 주세요.' }))
        }
      }
    } catch {
      if (sequence.current === version) setState({ account: null, ready: true, busy: false, profileEnabled: false, error: 'Chrome 계정을 확인하지 못했어요. 다시 시도해 주세요.' })
    }
  }, [configured])

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0)
    const update = () => { void refresh() }
    const visible = () => { if (document.visibilityState === 'visible') update() }
    const unsubscribe = storage.subscribe(changes => { if (PROFILE_ENABLED_KEY in changes) update() })
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', visible)
    if (available) chrome.identity.onSignInChanged.addListener(update)
    return () => {
      window.clearTimeout(timer)
      cancelRequests()
      unsubscribe()
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', visible)
      if (available) chrome.identity.onSignInChanged.removeListener(update)
    }
  }, [available, refresh, cancelRequests])

  async function connectProfile() {
    if (!configured || interactive.current) return
    interactive.current = true
    const version = ++sequence.current
    controller.current?.abort()
    const request = new AbortController()
    controller.current = request
    setState(previous => ({ ...previous, busy: true, error: null }))
    try {
      const profile = await requestGoogleProfile(true, request.signal)
      if (sequence.current !== version) return
      await storage.set(PROFILE_ENABLED_KEY, true)
      if (sequence.current === version) setState({ account: profile, ready: true, busy: false, profileEnabled: true, error: null })
    } catch {
      if (sequence.current === version) setState(previous => ({ ...previous, busy: false, error: 'Google 프로필 연결을 완료하지 못했어요. 다시 시도해 주세요.' }))
    } finally { interactive.current = false }
  }

  async function hideProfile() {
    if (interactive.current) return
    interactive.current = true
    const version = ++sequence.current
    controller.current?.abort()
    setState(previous => ({ ...previous, busy: true, error: null }))
    try {
      await storage.set(PROFILE_ENABLED_KEY, false)
      if (sequence.current === version) setState(previous => ({ ...previous, account: null, profileEnabled: false }))
      await chrome.identity.clearAllCachedAuthTokens().catch(() => undefined)
      const account = await readChromeAccount()
      if (sequence.current === version) setState({ account, ready: true, busy: false, profileEnabled: false, error: null })
    } catch {
      if (sequence.current === version) setState(previous => ({ ...previous, busy: false, error: '프로필 표시 설정을 바꾸지 못했어요. 다시 시도해 주세요.' }))
    } finally { interactive.current = false }
  }

  async function openChromeSettings() {
    try { await chrome.tabs.create({ url: 'chrome://settings/people' }) }
    catch { setState(previous => ({ ...previous, error: 'Chrome 설정을 열지 못했어요. Chrome의 프로필 메뉴를 이용해 주세요.' })) }
  }

  return { ...state, available, configured, refresh, connectProfile, hideProfile, openChromeSettings }
}
