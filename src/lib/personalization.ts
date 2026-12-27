import type { Article, ArtId, NewsPreferences, Shortcut, ShortcutFolder, Todo, WidgetConfig, WidgetId } from '../types'

export const WIDGET_NAMES: Record<WidgetId, string> = { search: 'Google 검색', shortcuts: '사이트 바로가기', tasks: '오늘의 할 일', news: '뉴스', notes: '메모', hanja: '오늘의 한자', dday: 'D-day', goals: '올해의 목표', timetable: '원형 시간표' }
export const DEFAULT_LAYOUT: WidgetConfig[] = [
  { id: 'search', visible: true, width: 12 }, { id: 'shortcuts', visible: true, width: 8 },
  { id: 'tasks', visible: true, width: 4 },
  { id: 'goals', visible: true, width: 6 }, { id: 'timetable', visible: true, width: 6 },
  { id: 'news', visible: true, width: 8 },
  { id: 'dday', visible: true, width: 4 }, { id: 'hanja', visible: true, width: 4 }, { id: 'notes', visible: true, width: 4 },
]
export const DEFAULT_NEWS: NewsPreferences = { interests: [], excludedKeywords: [], excludedSources: [], hideRead: false }
export const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase().trim()
export function parseTerms(value: unknown): string[] {
  const list = typeof value === 'string' ? value.split(/[,\n]/) : Array.isArray(value) ? value : []
  return [...new Map(list.filter((term): term is string => typeof term === 'string').map(term => term.trim().slice(0, 60)).filter(Boolean).map(term => [normalize(term), term])).values()].slice(0, 30)
}
export function parseNewsPreferences(value: unknown): NewsPreferences {
  const data = value && typeof value === 'object' ? value as Partial<NewsPreferences> : {}
  return { interests: parseTerms(data.interests), excludedKeywords: parseTerms(data.excludedKeywords), excludedSources: parseTerms(data.excludedSources), hideRead: data.hideRead === true }
}
export function matchesNews(article: Article, preferences: NewsPreferences, read: boolean): boolean {
  const text = normalize(`${article.title} ${article.summary}`)
  const source = normalize(article.source)
  return !(preferences.hideRead && read) &&
    !preferences.excludedKeywords.some(term => text.includes(normalize(term))) &&
    !preferences.excludedSources.some(term => source.includes(normalize(term))) &&
    (!preferences.interests.length || preferences.interests.some(term => text.includes(normalize(term))))
}
export function parseLayout(value: unknown): WidgetConfig[] {
  const result: WidgetConfig[] = []
  if (Array.isArray(value)) for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const fallback = DEFAULT_LAYOUT.find(widget => widget.id === item.id)
    if (!fallback || result.some(widget => widget.id === item.id)) continue
    const width = [4, 6, 8, 12].includes(item.width) ? item.width : fallback.width
    const p = item.placement
    const placement = p && Number.isInteger(p.column) && p.column >= 0 && p.column <= 12 - width && p.column % 2 === 0 &&
      Number.isInteger(p.row) && p.row >= 0 && p.row <= 200 && Number.isInteger(p.height) && p.height >= 1 && p.height <= 14
      ? { column: p.column, row: p.row, height: p.height } : undefined
    result.push({ id: fallback.id, visible: typeof item.visible === 'boolean' ? item.visible : true, width, ...(placement ? { placement } : {}), ...(item.heightMode === 'auto' || item.heightMode === 'fixed' ? { heightMode: item.heightMode } : {}) })
  }
  const emptyLayout = result.length > 0 && result.every(item => !item.visible)
  for (const widget of DEFAULT_LAYOUT) {
    if (result.some(item => item.id === widget.id)) continue
    if (emptyLayout && (widget.id === 'goals' || widget.id === 'timetable')) {
      result.push({ ...widget, visible: false })
      continue
    }
    // Insert new sidebar cards without resetting existing visibility, order or widths.
    const sidebarIndex = widget.id === 'dday' ? result.findIndex(item => item.id === 'hanja' || item.id === 'notes') :
      widget.id === 'hanja' ? result.findIndex(item => item.id === 'notes') : -1
    result.splice(sidebarIndex < 0 ? result.length : sidebarIndex, 0, { ...widget })
  }
  return result
}
export function groupSidebarWidgets(layout: WidgetConfig[]): WidgetConfig[][] {
  const groups: WidgetConfig[][] = []
  const isSidebar = (widget: WidgetConfig) => widget.width === 4 && ['dday', 'hanja', 'notes'].includes(widget.id)
  for (const widget of layout) {
    const previous = groups.at(-1)
    // Only adjacent narrow sidebar cards share a column; honor custom widths and order.
    if (isSidebar(widget) && previous && isSidebar(previous[0]!)) previous.push(widget)
    else groups.push([widget])
  }
  return groups
}
export function safeSiteUrl(input: string): string | null {
  try {
    const trimmed = input.trim()
    if (!trimmed || Array.from(trimmed).some(character => character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127)) return null
    const hostWithPort = /^(?:localhost|(?:[a-z\d-]+\.)+[a-z\d-]+):\d+(?:[/?#]|$)/i.test(trimmed)
    const value = /^[a-z][a-z\d+.-]*:/i.test(trimmed) && !hostWithPort ? trimmed : `https://${trimmed}`
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && url.hostname && !url.username && !url.password ? url.href : null
  } catch { return null }
}
export const isImageData = (value: unknown): value is string => typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(value)
export function isShortcut(value: unknown): value is Shortcut {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<Shortcut>
  return typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string' && safeSiteUrl(item.url) === item.url && (item.folderId === null || typeof item.folderId === 'string') && Number.isFinite(item.position) && (item.icon === undefined || (isImageData(item.icon) && item.icon.length < 150000))
}
export function isFolder(value: unknown): value is ShortcutFolder {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<ShortcutFolder>
  return typeof item.id === 'string' && typeof item.name === 'string' && Number.isFinite(item.position)
}
export function isTodo(value: unknown): value is Todo {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<Todo>
  return typeof item.id === 'string' && typeof item.text === 'string' && typeof item.pinned === 'boolean' && Number.isFinite(item.createdAt) && (item.completedAt === null || typeof item.completedAt === 'number' && Number.isFinite(item.completedAt))
}
export function faviconUrl(url: string): string {
  if (typeof chrome !== 'undefined' && chrome.runtime?.id && typeof chrome.runtime.getURL === 'function') {
    const icon = new URL(chrome.runtime.getURL('/_favicon/'))
    icon.searchParams.set('pageUrl', url)
    icon.searchParams.set('size', '64')
    return icon.href
  }
  return new URL('/favicon.ico', url).href
}
export function moveBefore<T extends { id: string }>(items: T[], id: string, beforeId?: string): T[] {
  const moving = items.find(item => item.id === id)
  if (!moving || id === beforeId) return items
  const rest = items.filter(item => item.id !== id)
  const index = rest.findIndex(item => item.id === beforeId)
  rest.splice(index < 0 ? rest.length : index, 0, moving)
  return rest
}
export function eligibleArts(favorites: ArtId[], hasCustom: boolean): ArtId[] { return favorites.filter(id => id !== 'custom' || hasCustom) }
export function dailyArt(arts: ArtId[], fallback: ArtId, now: Date): ArtId {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
  return arts.length ? arts[((day % arts.length) + arts.length) % arts.length]! : fallback
}
