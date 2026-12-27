import { useCallback, useEffect, useRef, useState } from 'react'
import { parseSettings } from '../lib/constants'
import { isArticle } from '../lib/feeds'
import { storage } from '../lib/storage'
import type { StorageChanges, StorageValues } from '../lib/storage'
import type { Article, CalendarEvent, Note, Settings } from '../types'
import type { Goal, GoalLog } from '../types'
import { detachPractice, isGoal, isGoalLog, withCompletion } from '../lib/goals'
import { compareEvents, isCalendarEvent } from '../lib/calendar'
import { loadWorkspaceValues } from '../lib/workspaceMigration'
import type { NewsPreferences, Shortcut, ShortcutFolder, Todo, WidgetConfig } from '../types'
import { isFolder, isShortcut, isTodo, parseLayout, parseNewsPreferences } from '../lib/personalization'
import { isThemeAsset, parseThemeSet, THEME_PRESETS } from '../lib/themes'
import type { ThemeAsset, ThemeSet } from '../types'
import { parseWeatherPreferences } from '../lib/weather'
import type { WeatherPreferences } from '../lib/weather'
import { DAILY_WISDOM, savedWisdom, WISDOM_BOOKMARK_PREFIX } from '../lib/wisdom'

export function isNote(value: unknown): value is Note {
  if (!value || typeof value !== 'object') return false
  const note = value as Partial<Note>
  return typeof note.id === 'string' && typeof note.title === 'string' && typeof note.body === 'string' && typeof note.updatedAt === 'number' && typeof note.pinned === 'boolean' && ['butter', 'sage', 'rose'].includes(note.color ?? '')
}
interface PlannerChanges {
  goal?: Goal
  events?: CalendarEvent[]
  logs?: GoalLog[]
  removeEvents?: string[]
  removeLogs?: string[]
  removeGoal?: string
}

export function useWorkspace() {
  const [values, setValues] = useState<StorageValues>({})
  const valuesRef = useRef<StorageValues>({})
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [pending, setPending] = useState(0)
  const [saveError, setSaveError] = useState(false)
  const queues = useRef(new Map<string, Promise<void>>())
  const pendingKeys = useRef(new Map<string, number>())
  const failed = useRef(new Map<string, unknown>())
  const merge = useCallback((changes: StorageChanges) => {
    const next = { ...valuesRef.current }
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) delete next[key]
      else next[key] = value
    }
    valuesRef.current = next
    setValues(next)
  }, [])
  useEffect(() => {
    let active = true
    let loaded = false
    const duringLoad: StorageChanges = {}
    const unsubscribe = storage.subscribe(changes => {
      if (!active) return
      if (!loaded) Object.assign(duringLoad, changes)
      else merge(Object.fromEntries(Object.entries(changes).filter(([key]) => !pendingKeys.current.has(key))))
    })
    void loadWorkspaceValues().then(data => {
      if (!active) return
      merge({ ...data, ...duringLoad })
      loaded = true
      setReady(true)
    }).catch(() => { if (active) setLoadError(true) })
    return () => { active = false; unsubscribe() }
  }, [merge])
  // Separate note keys prevent edits to different notes in different tabs from
  // replacing the collection. Writes to the same key stay ordered.
  const writeBatch = useCallback((changes: StorageChanges, optimistic = true) => {
    const keys = Object.keys(changes)
    if (!keys.length) return Promise.resolve(true)
    if (optimistic) merge(changes)
    for (const key of keys) pendingKeys.current.set(key, (pendingKeys.current.get(key) ?? 0) + 1)
    setPending(count => count + 1)
    const previous = Promise.all(keys.map(key => queues.current.get(key)))
    let succeeded = false
    const job = previous.then(async () => {
      try {
        await storage.apply(changes)
        if (!optimistic) merge(changes)
        succeeded = true
        for (const key of keys) failed.current.delete(key)
      } catch {
        if (optimistic) for (const key of keys) failed.current.set(key, changes[key])
      } finally {
        for (const key of keys) {
          const remaining = (pendingKeys.current.get(key) ?? 1) - 1
          if (remaining) pendingKeys.current.set(key, remaining)
          else pendingKeys.current.delete(key)
        }
        setPending(count => count - 1)
        setSaveError(failed.current.size > 0)
      }
    })
    for (const key of keys) queues.current.set(key, job)
    return job.then(() => {
      for (const key of keys) if (queues.current.get(key) === job) queues.current.delete(key)
      return succeeded
    })
  }, [merge])
  const write = (key: string, value: unknown, optimistic = true) => writeBatch({ [key]: value }, optimistic)
  const settings = parseSettings(values.settings)
  const notes = Object.entries(values).filter(([key, value]) => key.startsWith('note:') && isNote(value)).map(([, value]) => value as Note).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt)
  const bookmarks = Object.entries(values).filter(([key, value]) => key.startsWith('bookmark:') && isArticle(value)).map(([, value]) => value as Article)
  const shortcuts = Object.entries(values).filter(([key, value]) => key.startsWith('shortcut:') && isShortcut(value)).map(([, value]) => value as Shortcut).sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
  const folders = Object.entries(values).filter(([key, value]) => key.startsWith('folder:') && isFolder(value)).map(([, value]) => value as ShortcutFolder).sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
  const todos = Object.entries(values).filter(([key, value]) => key.startsWith('todo:') && isTodo(value)).map(([, value]) => value as Todo).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  const events = Object.entries(values).flatMap(([key, value]) => key.startsWith('event:') && isCalendarEvent(value) && key === `event:${value.id}` ? [value] : []).sort(compareEvents)
  const goals = Object.entries(values).flatMap(([key, value]) => key.startsWith('goal:') && isGoal(value) && key === `goal:${value.id}` ? [value] : []).sort((a, b) => a.createdAt - b.createdAt)
  const goalLogs = Object.entries(values).flatMap(([key, value]) => key.startsWith('practice:') && isGoalLog(value) && key === `practice:${value.id}` ? [value] : [])
  function savePlanner({ goal, events = [], logs = [], removeEvents, removeLogs, removeGoal }: PlannerChanges, optimistic = true) {
    const changes: StorageChanges = {}
    if ((goal && !isGoal(goal)) || !logs.every(isGoalLog) || !events.every(isCalendarEvent)) return Promise.resolve(false)
    if (goal) changes[`goal:${goal.id}`] = goal
    for (const event of events) {
      const key = `event:${event.id}`
      const old = valuesRef.current[key]
      if (!removeGoal && isCalendarEvent(old) && old.goalLink && old.goalLink.goalId !== event.goalLink?.goalId) {
        const log = detachPractice(old, goals)
        if (log) changes[`practice:${log.id}`] = log
      }
      changes[key] = event
    }
    for (const log of logs) changes[`practice:${log.id}`] = log
    for (const id of removeLogs ?? []) changes[`practice:${id}`] = undefined
    for (const id of removeEvents ?? []) changes[`event:${id}`] = undefined
    if (removeGoal) changes[`goal:${removeGoal}`] = undefined
    return writeBatch(changes, optimistic)
  }
  const readArticles = new Set(Object.entries(values).filter(([key, value]) => key.startsWith('read:') && typeof value === 'number' && Number.isFinite(value)).map(([key]) => key.slice(5)))
  const themes = Object.entries(values).flatMap(([key, value]) => { const theme = key.startsWith('theme:') ? parseThemeSet(value) : null; return theme && key === `theme:${theme.id}` ? [theme] : [] }).sort((a, b) => b.updatedAt - a.updatedAt)
  const themeAssets = Object.fromEntries(Object.entries(values).filter(([key, value]) => key.startsWith('theme-asset:') && isThemeAsset(value) && value.id === key)) as Record<string, ThemeAsset>
  const activeTheme = [...THEME_PRESETS, ...themes].find(theme => theme.id === values.activeThemeId) ?? null
  return {
    ready, loadError, saveError, saving: pending > 0, settings, notes, bookmarks, shortcuts, folders, todos, events, goals, goalLogs, savePlanner, readArticles, themes, themeAssets, activeTheme,
    wisdomBookmarks: savedWisdom(values),
    toggleWisdomBookmark: (id: string) => {
      if (!DAILY_WISDOM.some(wisdom => wisdom.id === id)) return Promise.resolve(false)
      const key = WISDOM_BOOKMARK_PREFIX + id
      const savedAt = valuesRef.current[key]
      const exists = typeof savedAt === 'number' && Number.isFinite(savedAt) && savedAt >= 0
      return write(key, exists ? undefined : Date.now())
    },
    weatherPreferences: parseWeatherPreferences(values.weatherPreferences),
    updateWeatherPreferences: (patch: Partial<WeatherPreferences>) => write('weatherPreferences', parseWeatherPreferences({ ...parseWeatherPreferences(valuesRef.current.weatherPreferences), ...patch })),
    applyTheme: (id: string | null) => write('activeThemeId', id ?? undefined),
    saveTheme: async (theme: ThemeSet, assets: ThemeAsset[]) => {
      for (const asset of assets) if ((!isThemeAsset(valuesRef.current[asset.id]) || failed.current.has(asset.id)) && !await write(asset.id, asset)) return false
      return await write(`theme:${theme.id}`, theme)
    },
    deleteTheme: (id: string) => { if (valuesRef.current.activeThemeId === id) void write('activeThemeId', undefined); return write(`theme:${id}`, undefined) },
    layout: parseLayout(values.layout), newsPreferences: parseNewsPreferences(values.newsPreferences),
    customImage: typeof values.customImage === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(values.customImage) ? values.customImage : null,
    updateSettings: (patch: Partial<Settings>) => write('settings', { ...parseSettings(valuesRef.current.settings), ...patch }),
    setCustomImage: (image: string | null) => write('customImage', image ?? undefined),
    saveNote: (note: Note) => write(`note:${note.id}`, note),
    deleteNote: (id: string) => write(`note:${id}`, undefined),
    saveShortcut: (shortcut: Shortcut) => write(`shortcut:${shortcut.id}`, shortcut),
    deleteShortcut: (id: string) => write(`shortcut:${id}`, undefined),
    saveFolder: (folder: ShortcutFolder) => write(`folder:${folder.id}`, folder),
    deleteFolder: (id: string) => {
      // Keep websites when a folder is removed; missing folders also render as ungrouped.
      for (const [key, value] of Object.entries(valuesRef.current)) if (key.startsWith('shortcut:') && isShortcut(value) && value.folderId === id) write(key, { ...value, folderId: null })
      write(`folder:${id}`, undefined)
    },
    saveTodo: (todo: Todo) => write(`todo:${todo.id}`, todo),
    deleteTodo: (id: string) => write(`todo:${id}`, undefined),
    saveEvent: (event: CalendarEvent) => savePlanner({ events: [event] }),
    setEventCompleted: (id: string, completed: boolean, amount?: number) => {
      const event = valuesRef.current[`event:${id}`]
      if (!isCalendarEvent(event) || event.id !== id) return Promise.resolve(false)
      return write(`event:${id}`, withCompletion(event, completed, amount, goals.find(g => g.id === event.goalLink?.goalId)?.kind))
    },
    updateNewsPreferences: (preferences: NewsPreferences) => write('newsPreferences', parseNewsPreferences(preferences)),
    markRead: (id: string, read = true) => write(`read:${encodeURIComponent(id)}`, read ? Date.now() : undefined),
    updateLayout: (layout: WidgetConfig[]) => write('layout', parseLayout(layout), false),
    toggleBookmark: (article: Article) => {
      const key = `bookmark:${encodeURIComponent(article.id)}`
      write(key, valuesRef.current[key] ? undefined : article)
    },
    retry: () => void writeBatch(Object.fromEntries(failed.current)),
  }
}
export type Workspace = ReturnType<typeof useWorkspace>
