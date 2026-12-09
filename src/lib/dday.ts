import type { CalendarEvent } from '../types'
import { isDateKey } from './calendar'
import { contrastRatio, mixColor } from './themes'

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

export function dDayColors(days: number, accent: string, surface: string): { backgroundColor: string; color: string } {
  // Every approaching day strengthens the theme color; today and overdue stay strongest.
  const weight = 0.12 + 0.88 / (1 + Math.max(0, days) / 10)
  const backgroundColor = mixColor(accent, surface, weight)
  const color = contrastRatio(backgroundColor, '#ffffff') >= contrastRatio(backgroundColor, '#000000') ? '#ffffff' : '#000000'
  return { backgroundColor, color }
}

export function calendarDDays(events: CalendarEvent[], today: string): CalendarEvent[] {
  return events.filter(event => event.showDDay === true).sort((a, b) => {
    const aPast = a.date < today
    const bPast = b.date < today
    return Number(a.completedAt != null) - Number(b.completedAt != null) || Number(aPast) - Number(bPast) ||
      (aPast ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) ||
      a.title.localeCompare(b.title, 'ko') || a.id.localeCompare(b.id)
  })
}
