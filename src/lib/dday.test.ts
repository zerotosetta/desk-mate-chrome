import { describe, expect, it } from 'vitest'
import { calendarDDays, dDayDescription, dDayLabel, daysUntil } from './dday'
import type { CalendarEvent } from '../types'

const item: CalendarEvent = { id: 'trip', title: '여행', date: '2026-12-25', updatedAt: 100, startTime: null, endTime: null, description: '', color: 'blue', showDDay: true }

describe('D-day calendar arithmetic', () => {
  it('uses calendar dates across leap days, year changes and DST transitions', () => {
    for (const [today, target, days] of [
      ['2026-12-06', '2026-12-25', 19], ['2026-12-25', '2026-12-25', 0],
      ['2027-01-01', '2026-12-31', -1], ['2024-02-28', '2024-03-01', 2],
      ['2025-02-28', '2025-03-01', 1], ['2026-03-08', '2026-03-09', 1],
      ['2026-11-01', '2026-11-02', 1], ['0099-12-31', '0100-01-01', 1],
    ] as const) expect(daysUntil(target, today)).toBe(days)
    expect(() => daysUntil('2026-02-29', '2026-12-06')).toThrow(RangeError)
    expect(() => daysUntil('2026-12-06', '')).toThrow(RangeError)
  })
  it('labels future, today and past without including the target day twice', () => {
    expect([1, 0, -1].map(dDayLabel)).toEqual(['D-1', 'D-Day', 'D+1'])
    expect([1, 0, -1].map(dDayDescription)).toEqual(['1일 남았어요', '오늘이에요', '1일 지났어요'])
  })
})

describe('calendar D-days', () => {
  it('includes only explicitly checked calendar events, keeping the original event reference', () => {
    const events = [item, { ...item, id: 'unchecked', showDDay: false }, { ...item, id: 'old', showDDay: undefined }]
    expect(calendarDDays(events, '2026-12-06')).toEqual([item])
    expect(calendarDDays(events, '2026-12-06')[0]).toBe(item)
    expect(calendarDDays([{ ...item, showDDay: false }], '2026-12-06')).toEqual([])
  })
  it('shows today and approaching dates first, followed by recently passed dates', () => {
    const dates = ['2026-12-25', '2026-12-05', '2026-12-06', '2026-11-01', '2026-12-07']
    const items = dates.map(date => ({ ...item, id: date, date }))
    expect(calendarDDays(items, '2026-12-06').map(value => value.date)).toEqual(['2026-12-06', '2026-12-07', '2026-12-25', '2026-12-05', '2026-11-01'])
    expect(items.map(value => value.date)).toEqual(dates)
  })
})
