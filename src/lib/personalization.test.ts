import { afterEach, describe, expect, it, vi } from 'vitest'
import { dailyArt, DEFAULT_LAYOUT, eligibleArts, faviconUrl, groupSidebarWidgets, isShortcut, matchesNews, moveBefore, parseLayout, parseNewsPreferences, parseTerms, safeSiteUrl } from './personalization'
import type { Article } from '../types'

afterEach(() => vi.unstubAllGlobals())
describe('safe sites and layout migration', () => {
  it('normalizes web links and rejects executable schemes, credentials, and control characters', () => {
    expect(safeSiteUrl(' example.com/path?q=한글 ')).toBe('https://example.com/path?q=%ED%95%9C%EA%B8%80')
    expect(safeSiteUrl('localhost:5173')).toBe('https://localhost:5173/')
    expect(safeSiteUrl('http://localhost:5173')).toBe('http://localhost:5173/')
    for (const input of ['javascript:alert(1)', 'data:text/html,test', 'file:///etc/passwd', 'https://name:password@example.com', 'https://exam\nple.com', 'https://exa mple.com', '']) expect(safeSiteUrl(input)).toBeNull()
    expect(isShortcut({ id: '1', title: 'unsafe', url: 'javascript:alert(1)', position: 0, folderId: null })).toBe(false)
    expect(isShortcut({ id: '1', title: 'icon', url: 'https://example.com/', position: 0, folderId: null, icon: 'data:image/svg+xml,<svg onload=alert(1) />' })).toBe(false)
  })
  it('constructs the extension favicon endpoint without exposing the page URL to a third-party service', () => {
    vi.stubGlobal('chrome', { runtime: { id: 'test', getURL: (path: string) => `chrome-extension://test${path}` } })
    const icon = new URL(faviconUrl('https://example.com/path?q=one&other=two'))
    expect(icon.origin).toBe('null')
    expect(icon.protocol).toBe('chrome-extension:')
    expect(icon.pathname).toBe('/_favicon/')
    expect(icon.searchParams.get('pageUrl')).toBe('https://example.com/path?q=one&other=two')
    expect(icon.searchParams.get('size')).toBe('64')
  })
  it('preserves visibility and ordering while repairing corrupt or older layout data', () => {
    expect(parseLayout(null)).toEqual(DEFAULT_LAYOUT)
    const result = parseLayout([{ id: 'notes', visible: false, width: 999 }, { id: 'notes', width: 12 }, { id: 'bogus' }, null])
    expect(result.find(widget => widget.id === 'notes')).toEqual({ id: 'notes', visible: false, width: 4 })
    expect(result).toHaveLength(DEFAULT_LAYOUT.length)
    expect(new Set(result.map(item => item.id)).size).toBe(DEFAULT_LAYOUT.length)
    const legacy = DEFAULT_LAYOUT.filter(widget => widget.id !== 'hanja').map(widget => widget.id === 'notes' ? { ...widget, visible: false } : widget)
    const migrated = parseLayout(legacy)
    expect(migrated.filter(widget => widget.id !== 'hanja')).toEqual(legacy)
    expect(migrated.findIndex(widget => widget.id === 'hanja')).toBe(migrated.findIndex(widget => widget.id === 'notes') - 1)
    expect(parseLayout(migrated)).toEqual(migrated)
  })
  it('adds D-day to old layouts without resetting existing settings', () => {
    const legacy = DEFAULT_LAYOUT.filter(widget => widget.id !== 'dday').map(widget => widget.id === 'notes' ? { ...widget, visible: false } : widget)
    const migrated = parseLayout(legacy)
    expect(migrated.filter(widget => widget.id !== 'dday')).toEqual(legacy)
    expect(migrated.findIndex(widget => widget.id === 'dday')).toBe(migrated.findIndex(widget => widget.id === 'hanja') - 1)
    expect(parseLayout(migrated)).toEqual(migrated)
  })
  it('stacks adjacent narrow sidebar cards without changing saved order or explicit widths', () => {
    expect(groupSidebarWidgets(DEFAULT_LAYOUT).at(-1)?.map(widget => widget.id)).toEqual(['dday', 'hanja', 'notes'])
    expect(groupSidebarWidgets(DEFAULT_LAYOUT).flat()).toEqual(DEFAULT_LAYOUT)
    const wide = parseLayout(DEFAULT_LAYOUT.map(widget => widget.id === 'hanja' ? { ...widget, width: 6 } : widget))
    expect(groupSidebarWidgets(wide).every(group => group.length === 1)).toBe(true)
    const reordered = moveBefore(DEFAULT_LAYOUT, 'hanja', 'search')
    expect(groupSidebarWidgets(reordered)[0]?.map(widget => widget.id)).toEqual(['hanja'])
    expect(groupSidebarWidgets(reordered).flat()).toEqual(reordered)
  })
  it('reorders without dropping items and ignores stale drag identifiers', () => {
    const list = [{ id: 'one' }, { id: 'two' }, { id: 'three' }]
    expect(moveBefore(list, 'three', 'one').map(item => item.id)).toEqual(['three', 'one', 'two'])
    expect(moveBefore(list, 'one').map(item => item.id)).toEqual(['two', 'three', 'one'])
    expect(moveBefore(list, 'missing', 'one')).toBe(list)
    expect(list.map(item => item.id)).toEqual(['one', 'two', 'three'])
  })
})
describe('news preferences', () => {
  const article: Article = { id: '1', title: '새로운 React 도구', summary: 'AI로 디자인하기', source: '테크일보', feedId: 'tech', publishedAt: null, url: 'https://example.com/' }
  it('deduplicates and limits user-supplied terms safely', () => {
    expect(parseTerms(' React ,react, Ｒｅａｃｔ, AI\n디자인')).toEqual(['Ｒｅａｃｔ', 'AI', '디자인'])
    expect(parseTerms([null, 42, '', 'AI'])).toEqual(['AI'])
    expect(parseTerms(Array.from({ length: 40 }, (_, i) => `${i}`))).toHaveLength(30)
    expect(parseNewsPreferences(null)).toEqual({ interests: [], excludedKeywords: [], excludedSources: [], hideRead: false })
  })
  it('combines any matching interest with exclusions and read state', () => {
    expect(matchesNews(article, parseNewsPreferences({ interests: ['vue', 'react'] }), false)).toBe(true)
    expect(matchesNews(article, parseNewsPreferences({ interests: ['주식'] }), false)).toBe(false)
    expect(matchesNews(article, parseNewsPreferences({ interests: ['AI'], excludedKeywords: ['디자인'] }), false)).toBe(false)
    expect(matchesNews(article, parseNewsPreferences({ excludedSources: ['테크'] }), false)).toBe(false)
    expect(matchesNews(article, parseNewsPreferences({ hideRead: true }), true)).toBe(false)
    expect(matchesNews(article, parseNewsPreferences({ hideRead: false }), true)).toBe(true)
  })
})
describe('art rotation', () => {
  it('changes at local day boundaries, stays consistent within the day, and handles empty favorites', () => {
    const arts = eligibleArts(['grove', 'dunes', 'tide', 'custom'], false)
    expect(arts).toEqual(['grove', 'dunes', 'tide'])
    const morning = dailyArt(arts, 'grove', new Date(2026, 11, 2, 1))
    expect(dailyArt(arts, 'grove', new Date(2026, 11, 2, 23, 59))).toBe(morning)
    expect(dailyArt(arts, 'grove', new Date(2026, 11, 3))).not.toBe(morning)
    expect(dailyArt([], 'dunes', new Date())).toBe('dunes')
    expect(dailyArt(['custom'], 'grove', new Date())).toBe('custom')
  })
})
