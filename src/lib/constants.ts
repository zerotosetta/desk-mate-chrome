import type { Feed, PanelTextAdjustments, Settings } from '../types'
export const PANEL_TEXT_MIN = -2
export const PANEL_TEXT_MAX = 6
export const DEFAULT_PANEL_TEXT_ADJUSTMENTS: PanelTextAdjustments = { title: 1, body: 1, caption: 1 }
export const DEFAULT_SETTINGS: Settings = {
  art: 'grove', accent: 'olive', name: '', showClock: true, clearPanels: true, imageShade: 35,
  panelTextAdjustments: DEFAULT_PANEL_TEXT_ADJUSTMENTS,
  enabledFeeds: ['general', 'tech', 'world'],
  artRotation: 'off', favoriteArts: ['grove', 'dunes', 'tide'],
}
export const ARTWORKS = [
  { id: 'grove', name: '고요한 숲', caption: 'A slower kind of morning', number: '01', file: 'art/grove.svg' },
  { id: 'dunes', name: '사막의 오후', caption: 'Somewhere, the sun stays', number: '02', file: 'art/dunes.svg' },
  { id: 'tide', name: '푸른 여운', caption: 'Let your thoughts drift', number: '03', file: 'art/tide.svg' },
] as const
export const FEEDS: Feed[] = [
  { id: 'general', name: 'Google 뉴스', category: '종합', description: '국내의 주요 소식을 한눈에', url: 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko', color: '#527658' },
  { id: 'tech', name: 'GeekNews', category: '테크', description: '개발, 기술 그리고 새로운 아이디어', url: 'https://feeds.feedburner.com/geeknews-feed', color: '#b27a45' },
  { id: 'world', name: 'BBC World', category: '세계', description: '세계 곳곳에서 전하는 소식 · 영어', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', color: '#627c98' },
]
export function parseSettings(value: unknown): Settings {
  const data = value && typeof value === 'object' ? value as Partial<Settings> : {}
  const text = data.panelTextAdjustments
  const adjustment = (key: keyof PanelTextAdjustments) => {
    const size = text && typeof text === 'object' ? text[key] : undefined
    return typeof size === 'number' && Number.isFinite(size) ? Math.max(PANEL_TEXT_MIN, Math.min(PANEL_TEXT_MAX, Math.round(size))) : DEFAULT_PANEL_TEXT_ADJUSTMENTS[key]
  }
  return {
    art: ['grove', 'dunes', 'tide', 'custom'].includes(data.art ?? '') ? data.art! : DEFAULT_SETTINGS.art,
    accent: ['olive', 'clay', 'blue'].includes(data.accent ?? '') ? data.accent! : DEFAULT_SETTINGS.accent,
    name: typeof data.name === 'string' ? data.name.slice(0, 20) : '',
    showClock: typeof data.showClock === 'boolean' ? data.showClock : true,
    clearPanels: typeof data.clearPanels === 'boolean' ? data.clearPanels : true,
    panelTextAdjustments: { title: adjustment('title'), body: adjustment('body'), caption: adjustment('caption') },
    imageShade: typeof data.imageShade === 'number' && Number.isFinite(data.imageShade) ? Math.min(70, Math.max(0, data.imageShade)) : 35,
    enabledFeeds: Array.isArray(data.enabledFeeds) ? FEEDS.filter(feed => data.enabledFeeds!.includes(feed.id)).map(feed => feed.id) : DEFAULT_SETTINGS.enabledFeeds,
    artRotation: ['off', 'tab', 'daily'].includes(data.artRotation ?? '') ? data.artRotation! : 'off',
    favoriteArts: Array.isArray(data.favoriteArts) ? (['grove', 'dunes', 'tide', 'custom'] as const).filter(id => data.favoriteArts!.includes(id)) : DEFAULT_SETTINGS.favoriteArts,
  }
}
