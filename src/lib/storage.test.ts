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
it('preserves the existing readability appearance when text sizes are missing', () => {
  expect(parseSettings({ clearPanels: false })).toMatchObject({ clearPanels: false, panelTextAdjustments: { title: 1, body: 1, caption: 1 } })
  expect(parseSettings({ panelTextAdjustments: { title: 4 } }).panelTextAdjustments).toEqual({ title: 4, body: 1, caption: 1 })
})
it('expands former default news subscriptions without overriding deliberate selections', () => {
  expect(parseSettings({ enabledFeeds: ['world', 'general', 'tech'] }).enabledFeeds).toEqual(DEFAULT_SETTINGS.enabledFeeds)
  expect(parseSettings({ enabledFeeds: ['general'] }).enabledFeeds).toEqual(['general'])
  expect(parseSettings({ enabledFeeds: [] }).enabledFeeds).toEqual([])
  expect(parseSettings({ enabledFeeds: ['general', 'tech', 'world'], feedCatalogVersion: 2 }).enabledFeeds).toEqual(['general', 'tech', 'world'])
  const updated = parseSettings({ enabledFeeds: ['general', 'tech', 'world'] })
  expect(parseSettings({ ...updated, enabledFeeds: ['general'] }).enabledFeeds).toEqual(['general'])
})
it('bounds text adjustments independently and rejects malformed stored values', () => {
  expect(parseSettings({ panelTextAdjustments: { title: -100, body: 999, caption: 2.6 } }).panelTextAdjustments).toEqual({ title: -2, body: 6, caption: 3 })
  expect(parseSettings({ panelTextAdjustments: { title: NaN, body: '5', caption: Infinity } }).panelTextAdjustments).toEqual({ title: 1, body: 1, caption: 1 })
  for (const panelTextAdjustments of [null, 'bad', [], { title: null, body: {}, caption: false }]) {
    expect(parseSettings({ panelTextAdjustments }).panelTextAdjustments).toEqual({ title: 1, body: 1, caption: 1 })
  }
})
