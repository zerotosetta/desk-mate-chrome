import { describe, expect, it } from 'vitest'
import { calendarDDays, dDayColors, dDayDescription, dDayLabel, daysUntil } from './dday'
import { contrastRatio, THEME_PRESETS } from './themes'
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
  it('strengthens the badge each approaching day and keeps text readable in every preset', () => {
    for (const { design } of THEME_PRESETS) {
      let previousDistance = Infinity
      for (let days = 30; days >= 0; days--) {
        const colors = dDayColors(days, design.accentColor, design.surfaceColor)
        const channels = (hex: string) => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16))
        const target = channels(design.accentColor)
        const distance = channels(colors.backgroundColor).reduce((sum, value, index) => sum + Math.abs(value - target[index]!), 0)
        expect(distance).toBeLessThan(previousDistance)
        expect(contrastRatio(colors.backgroundColor, colors.color)).toBeGreaterThanOrEqual(4.5)
        previousDistance = distance
      }
      expect(dDayColors(0, design.accentColor, design.surfaceColor).backgroundColor).toBe(design.accentColor)
      expect(dDayColors(-1, design.accentColor, design.surfaceColor)).toEqual(dDayColors(0, design.accentColor, design.surfaceColor))
    }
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
  it('hides completed records without deleting them and includes them again when reopened', () => {
    const completed = { ...item, id: 'done', date: '2026-12-05', completedAt: 0, comment: '잘 마쳤어요' }
    const events = [completed, item, { ...item, id: 'past', date: '2026-12-04' }]
    expect(calendarDDays(events, '2026-12-06').map(event => event.id)).toEqual(['trip', 'past'])
    expect(events).toHaveLength(3)
    expect(events[0]).toMatchObject({ completedAt: 0, comment: '잘 마쳤어요' })
    expect(calendarDDays([completed], '2026-12-06')).toEqual([])
    expect(calendarDDays([{ ...completed, completedAt: null }], '2026-12-06')).toHaveLength(1)
    expect(dDayLabel(daysUntil(completed.date, '2026-12-06'))).toBe('D+1')
  })
})
