import { describe, expect, it } from 'vitest'
import { compareEvents, dateKey, isCalendarEvent, isDateKey, isTime, localDate, monthDays, newCalendarEvent, shiftDay, shiftMonth } from './calendar'

describe('local calendar dates', () => {
  it('validates real dates including leap years without UTC shifts or short-year offsets', () => {
    for (const date of ['0001-01-01', '0099-12-31', '2000-02-29', '2028-02-29', '9999-12-31']) {
      expect(isDateKey(date)).toBe(true)
      expect(dateKey(localDate(date))).toBe(date)
    }
    for (const date of ['0000-01-01', '1900-02-29', '2026-02-29', '2026-04-31', '2026-13-01', '2026-01-00', '2026-1-1', '2026-01-01T00:00:00Z', null]) expect(isDateKey(date)).toBe(false)
  })
  it('builds a Sunday-first six-week month across year and leap-day boundaries', () => {
    const december = monthDays('2026-12-01')
    expect(december).toHaveLength(42)
    expect(december[0]).toBe('2026-11-29')
    expect(december.at(-1)).toBe('2027-01-09')
    expect(new Set(december).size).toBe(42)
    expect(monthDays('2028-02-01')).toContain('2028-02-29')
    expect(monthDays('0001-01-01')[0]).toBeNull()
    expect(monthDays('9999-12-01').filter(Boolean).every(isDateKey)).toBe(true)
  })
  it('moves days and months without skipping February or overflowing supported years', () => {
    expect(shiftMonth('2026-01-31', 1)).toBe('2026-02-01')
    expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01')
    expect(shiftDay('2028-02-28', 1)).toBe('2028-02-29')
    expect(shiftDay('2028-02-29', 1)).toBe('2028-03-01')
    expect(shiftDay('9999-12-31', 1)).toBe('9999-12-31')
    expect(shiftMonth('0001-01-01', -1)).toBe('0001-01-01')
  })
})
describe('calendar records', () => {
  const event = { ...newCalendarEvent('2026-12-04'), title: '팀 회의', startTime: '09:30', endTime: '10:00' }
  it('rejects malformed stored data and impossible time ranges', () => {
    expect(isCalendarEvent(event)).toBe(true)
    expect(isCalendarEvent({ ...event, startTime: null, endTime: null })).toBe(true)
    for (const patch of [{ title: '' }, { date: '2026-02-30' }, { startTime: '24:00' }, { startTime: null }, { endTime: '09:30' }, { endTime: '08:00' }, { color: 'unknown' }, { updatedAt: NaN }, { description: 'x'.repeat(1001) }]) expect(isCalendarEvent({ ...event, ...patch })).toBe(false)
    expect(isTime('23:59')).toBe(true)
    expect(isTime('12:60')).toBe(false)
  })
  it('orders all-day events before timed events and preserves a stable order', () => {
    const early = { ...event, id: 'early', startTime: '08:00', endTime: null }
    const allDay = { ...event, id: 'all-day', startTime: null, endTime: null }
    const nextDay = { ...event, id: 'next-day', date: '2026-12-05' }
    expect([nextDay, event, early, allDay].sort(compareEvents).map(item => item.id)).toEqual(['all-day', 'early', event.id, 'next-day'])
  })
  it('defaults D-day to unchecked and accepts older calendar events', () => {
    expect(newCalendarEvent('2026-12-06').showDDay).toBe(false)
    expect(isCalendarEvent({ ...event, showDDay: undefined })).toBe(true)
    expect(isCalendarEvent({ ...event, showDDay: true })).toBe(true)
    expect(isCalendarEvent({ ...event, showDDay: 'true' })).toBe(false)
  })
  it('preserves older events and validates completion dates and comments', () => {
    expect(newCalendarEvent('2026-12-09')).toMatchObject({ completedAt: null, comment: '' })
    expect(isCalendarEvent({ ...event, completedAt: undefined, comment: undefined })).toBe(true)
    expect(isCalendarEvent({ ...event, completedAt: 0, comment: '완료 기록\n다음에 참고할 내용' })).toBe(true)
    expect(isCalendarEvent({ ...event, completedAt: Date.now(), comment: 'x'.repeat(1000) })).toBe(true)
    for (const completedAt of [true, '2026-12-09', -1, NaN, Infinity, 8.64e15 + 1]) expect(isCalendarEvent({ ...event, completedAt })).toBe(false)
    for (const comment of [null, 1, {}, 'x'.repeat(1001)]) expect(isCalendarEvent({ ...event, comment })).toBe(false)
  })
})
