import type { CalendarEvent } from '../types'

export function dateKey(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function localDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  const result = new Date(0)
  // Local noon avoids UTC-date shifts and ordinary DST clock transitions.
  result.setHours(12, 0, 0, 0)
  result.setFullYear(year!, month! - 1, day!)
  return result
}
export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false
  return dateKey(localDate(value)) === value
}
export function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
}
export function monthKey(key: string): string { return `${key.slice(0, 7)}-01` }
export function shiftMonth(key: string, amount: number): string {
  const date = localDate(monthKey(key))
  date.setMonth(date.getMonth() + amount)
  return isDateKey(dateKey(date)) ? dateKey(date) : monthKey(key)
}
export function shiftDay(key: string, amount: number): string {
  const date = localDate(key)
  date.setDate(date.getDate() + amount)
  return isDateKey(dateKey(date)) ? dateKey(date) : key
}
export function monthDays(month: string): (string | null)[] {
  const first = localDate(monthKey(month))
  const start = first.getDate() - first.getDay()
  return Array.from({ length: 42 }, (_, index) => {
    const day = localDate(monthKey(month))
    day.setDate(start + index)
    const key = dateKey(day)
    return isDateKey(key) ? key : null
  })
}
export function dateLabel(key: string): string {
  return localDate(key).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })
}
export function eventTime(event: CalendarEvent): string {
  return event.startTime ? `${event.startTime}${event.endTime ? `–${event.endTime}` : ''}` : '종일'
}
export function compareEvents(first: CalendarEvent, second: CalendarEvent): number {
  return first.date.localeCompare(second.date) || (first.startTime ?? '').localeCompare(second.startTime ?? '') || first.title.localeCompare(second.title, 'ko') || first.id.localeCompare(second.id)
}
export function isCalendarEvent(value: unknown): value is CalendarEvent {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<CalendarEvent>
  return typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 100 &&
    typeof item.title === 'string' && item.title.trim().length > 0 && item.title.length <= 120 && isDateKey(item.date) &&
    (item.startTime === null || isTime(item.startTime)) &&
    (item.endTime === null || isTime(item.endTime) && isTime(item.startTime) && item.endTime > item.startTime) &&
    typeof item.description === 'string' && item.description.length <= 1000 && ['blue', 'sage', 'rose'].includes(item.color ?? '') &&
    (item.seriesId === undefined || typeof item.seriesId === 'string' && item.seriesId.length > 0 && item.seriesId.length <= 100) &&
    (item.goalLink === undefined || (!!item.goalLink && typeof item.goalLink.goalId === 'string' && item.goalLink.goalId.length > 0 && item.goalLink.goalId.length <= 100 &&
      typeof item.goalLink.count === 'boolean' && (item.goalLink.date === undefined || isDateKey(item.goalLink.date)) &&
      (item.goalLink.amount === undefined || Number.isFinite(item.goalLink.amount) && item.goalLink.amount > 0 && item.goalLink.amount <= 1e9))) &&
    (item.showDDay === undefined || typeof item.showDDay === 'boolean') &&
    (item.completedAt == null || typeof item.completedAt === 'number' && Number.isFinite(item.completedAt) && item.completedAt >= 0 && item.completedAt <= 8.64e15) &&
    (item.comment === undefined || typeof item.comment === 'string' && item.comment.length <= 1000) &&
    typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) && item.updatedAt >= 0
}
export function newCalendarEvent(date: string): CalendarEvent {
  return { id: crypto.randomUUID(), title: '', date, startTime: null, endTime: null, description: '', color: 'blue', updatedAt: Date.now(), showDDay: false, completedAt: null, comment: '' }
}
