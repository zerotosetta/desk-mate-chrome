import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS, parseSettings } from './constants'
import { storage } from './storage'

beforeEach(() => { localStorage.clear(); vi.unstubAllGlobals() })
describe('storage adapters', () => {
  it('isolates application data and safely reads malformed local JSON', async () => {
    localStorage.setItem('another-app', 'keep')
    localStorage.setItem('teum:broken', '{invalid')
    await storage.set('note:one', { title: '첫 메모' })
    await storage.set('note:two', { title: '다른 메모' })
    await storage.remove('note:one')
    expect(await storage.getAll()).toEqual({ broken: undefined, 'note:two': { title: '다른 메모' } })
    expect(localStorage.getItem('another-app')).toBe('keep')
  })
  it('uses chrome.storage.local in the installed extension and propagates quota errors', async () => {
    const set = vi.fn().mockRejectedValue(new Error('QUOTA_BYTES'))
    const get = vi.fn().mockResolvedValue({ 'teum:settings': { name: '틈' } })
    vi.stubGlobal('chrome', { storage: { local: { set, get } } })
    expect(await storage.get('settings')).toEqual({ name: '틈' })
    await expect(storage.set('settings', {})).rejects.toThrow('QUOTA_BYTES')
    expect(set).toHaveBeenCalledWith({ 'teum:settings': {} })
  })
})
it('validates old or corrupt preferences while preserving intentionally empty subscriptions', () => {
  expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS)
  expect(parseSettings({ art: 'missing', name: 42, enabledFeeds: ['unknown'], imageShade: 900 })).toMatchObject({ art: 'grove', name: '', enabledFeeds: [], imageShade: 70 })
  expect(parseSettings({ enabledFeeds: [] }).enabledFeeds).toEqual([])
})
