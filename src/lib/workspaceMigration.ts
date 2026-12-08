import type { CalendarEvent } from '../types'
import { isCalendarEvent, isDateKey } from './calendar'
import { storage } from './storage'

type LegacyDDay = Pick<CalendarEvent, 'id' | 'title' | 'date' | 'updatedAt'>
type MigrationStorage = Pick<typeof storage, 'getAll' | 'get' | 'set' | 'remove'>

function isLegacyDDay(value: unknown): value is LegacyDDay {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<LegacyDDay>
  return typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 100 &&
    typeof item.title === 'string' && item.title.trim().length > 0 && item.title.length <= 120 &&
    isDateKey(item.date) && typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) && item.updatedAt >= 0
}

export async function migrateLegacyDDays(store: MigrationStorage = storage) {
  const values = await store.getAll()
  for (const [key, value] of Object.entries(values)) {
    if (!key.startsWith('dday:') || !isLegacyDDay(value) || key !== `dday:${value.id}`) continue
    // Stable, namespaced IDs make retries safe even if removing the old key failed.
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
    const id = `dday-${Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')}`
    const eventKey = `event:${id}`
    const existing = await store.get<CalendarEvent>(eventKey)
    if (existing === undefined) {
      await store.set(eventKey, { id, title: value.title, date: value.date, updatedAt: value.updatedAt, startTime: null, endTime: null, description: '', color: 'blue', showDDay: true } satisfies CalendarEvent)
    } else if (!isCalendarEvent(existing) || existing.id !== id) {
      throw new Error('Cannot safely migrate a D-day into the calendar')
    }
    // Never discard the old record until its calendar event is durably saved.
    await store.remove(key)
  }
  return store.getAll()
}

export function loadWorkspaceValues() {
  // Complete migration before editing is enabled in any tab of this origin.
  return navigator.locks ? navigator.locks.request('teum-calendar-migration', () => migrateLegacyDDays()) : migrateLegacyDDays()
}
