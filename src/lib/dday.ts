import type { CalendarEvent } from '../types'
import { isDateKey } from './calendar'

export function daysUntil(target: string, today: string): number {
  if (!isDateKey(target) || !isDateKey(today)) throw new RangeError('Invalid D-day date')
  // Compare calendar dates at UTC midnight, so 23/25-hour DST days still count as one day.
  return (Date.parse(`${target}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000
}

export function dDayLabel(days: number): string {
  return days === 0 ? 'D-Day' : days > 0 ? `D-${days}` : `D+${Math.abs(days)}`
}

export function dDayDescription(days: number): string {
  return days === 0 ? '오늘이에요' : days > 0 ? `${days}일 남았어요` : `${Math.abs(days)}일 지났어요`
}

export function calendarDDays(events: CalendarEvent[], today: string): CalendarEvent[] {
  return events.filter(event => event.showDDay === true).sort((a, b) => {
    const aPast = a.date < today
    const bPast = b.date < today
    return Number(aPast) - Number(bPast) ||
      (aPast ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) ||
      a.title.localeCompare(b.title, 'ko') || a.id.localeCompare(b.id)
  })
}
