export type ArtId = 'grove' | 'dunes' | 'tide' | 'custom'
export type Accent = 'olive' | 'clay' | 'blue'
export type NewsCategoryId = 'general' | 'politics' | 'economy' | 'society' | 'world' | 'tech' | 'science' | 'culture' | 'entertainment' | 'sports' | 'health'
export type FeedId = NewsCategoryId | 'google-tech' | 'google-world'
export type NoteColor = 'butter' | 'sage' | 'rose'
export interface PanelTextAdjustments { title: number; body: number; caption: number }
export interface Settings {
  art: ArtId
  accent: Accent
  name: string
  showClock: boolean
  clearPanels: boolean
  panelTextAdjustments: PanelTextAdjustments
  imageShade: number
  enabledFeeds: FeedId[]
  feedCatalogVersion: number
  artRotation: 'off' | 'tab' | 'daily'
  favoriteArts: ArtId[]
}
export interface Note {
  id: string
  title: string
  body: string
  color: NoteColor
  pinned: boolean
  updatedAt: number
}
export interface Article {
  id: string
  title: string
  url: string
  source: string
  feedId: FeedId
  publishedAt: number | null
  summary: string
}
export interface Feed {
  id: FeedId
  categoryId: NewsCategoryId
  name: string
  category: string
  description: string
  url: string
  color: string
}
export interface Shortcut { id: string; title: string; url: string; folderId: string | null; position: number; icon?: string }
export interface ShortcutFolder { id: string; name: string; position: number }
export interface Todo { id: string; text: string; pinned: boolean; createdAt: number; completedAt: number | null }
export type EventColor = 'blue' | 'sage' | 'rose'
export type GoalKind = 'once' | 'habit' | 'amount'
export type GoalPeriod = 'day' | 'week' | 'month'
export interface Goal {
  id: string
  title: string
  year: number
  kind: GoalKind
  period: GoalPeriod
  target: number
  unit: string
  due: string | null
  finished: boolean
  createdAt: number
}
export interface GoalLink { goalId: string; count: boolean; amount?: number; date?: string }
export interface GoalLog { id: string; goalId: string; date: string; amount: number }
export interface CalendarEvent { id: string; title: string; date: string; startTime: string | null; endTime: string | null; description: string; color: EventColor; updatedAt: number; showDDay?: boolean; completedAt?: number | null; comment?: string; goalLink?: GoalLink; seriesId?: string }
export interface NewsPreferences { interests: string[]; excludedKeywords: string[]; excludedSources: string[]; hideRead: boolean }
export type WidgetId = 'search' | 'shortcuts' | 'tasks' | 'news' | 'notes' | 'hanja' | 'dday' | 'goals' | 'timetable'
export type WidgetWidth = 4 | 6 | 8 | 12
export interface PanelPlacement { column: number; row: number; height: number }
export type PanelHeightMode = 'auto' | 'fixed'
export interface WidgetConfig { id: WidgetId; visible: boolean; width: WidgetWidth; placement?: PanelPlacement; heightMode?: PanelHeightMode }
export type ThemeFont = 'system' | 'batang' | 'dodum' | 'cinzel'
export type ThemePattern = 'stars' | 'leaves' | 'runes' | 'scales' | 'honeycomb'
export interface ThemeDesign {
  backgroundMode: 'color' | 'pattern' | 'image'
  backgroundColor: string
  backgroundPattern: ThemePattern
  backgroundImage: string | null
  backgroundOpacity: number
  mainImage: string
  heroShade: number
  heroTextColor: string
  calendarTextColor: string
  calendarSaturdayColor: string
  calendarSundayColor: string
  calendarTransparency: number
  calendarBlur: number
  surfaceColor: string
  textColor: string
  accentColor: string
  bodyFont: ThemeFont
  headingFont: ThemeFont
}
export interface ThemeSet { id: string; name: string; description: string; design: ThemeDesign; updatedAt: number }
export interface ThemeAsset { id: string; name: string; data: string }
