import { describe, expect, it } from 'vitest'
import { isCalendarEvent, newCalendarEvent } from './calendar'
import { detachPractice, editSeries, goalProgress, isGoal, isGoalLog, linkFor, newGoal, plannedEvents, scheduleDates, weekOf, withCompletion } from './goals'
import { clockTime, minuteAt, point, sector, timeSegments } from './timetable'
import { DEFAULT_LAYOUT, parseLayout } from './personalization'
import type { Goal } from '../types'

const day = '2026-12-19'
const habit: Goal = { ...newGoal(2026), title: '기타 연습', kind: 'habit', target: 3 }
const schedule = { from: '2026-12-14', until: '2026-12-23', start: '14:00', end: '15:00', repeat: true, days: [0, 2, 5] }
const series = plannedEvents(schedule, habit, linkFor(habit))
const practice = (date: string) => ({ id: crypto.randomUUID(), goalId: habit.id, amount: 1, date })

describe('annual goals and calendar practice', () => {
  it('keeps saved positions and respects intentionally empty layouts', () => {
    const old = DEFAULT_LAYOUT.filter(item => !['goals','timetable'].includes(item.id))
    expect(parseLayout(old).slice(0, old.length)).toEqual(old)
    expect(parseLayout(old).slice(-2).map(item => item.id)).toEqual(['goals','timetable'])
    expect(parseLayout(old.map(item => ({ ...item, visible: false }))).some(panel => panel.visible)).toBe(false)
  })
  it('accepts valid annual goals and rejects malformed dates and amounts', () => {
    expect(isGoal(habit)).toBe(true)
    for (const change of [{ target: 8 }, { period: 'day' }, { kind: 'invalid' }, { due: '2027-01-01' }, { unit: 0 }]) expect(isGoal({ ...habit, ...change })).toBe(false)
    expect(isGoalLog(practice(day))).toBe(true)
    expect(isGoalLog({ ...practice(day), amount: NaN })).toBe(false)
  })
  it('creates distinct regular calendar events on selected days within the year', () => {
    expect(series.map(e => e.date)).toEqual(['2026-12-14','2026-12-16',day,'2026-12-21','2026-12-23'])
    expect(series.every(isCalendarEvent)).toBe(true)
    expect(new Set(series.map(e => e.seriesId)).size).toBe(1)
    expect(new Set(series.map(e => e.id)).size).toBe(5)
    expect(scheduleDates({ ...schedule, from: '2024-01-01', until: '2024-12-31', days: [0,1,2,3,4,5,6] })).toHaveLength(366)
    expect(scheduleDates({ ...schedule, days: [] })).toEqual([])
    expect(scheduleDates({ ...schedule, until: '2027-01-01' })).toEqual([])
    expect(plannedEvents({ ...schedule, start: '16:00' }, habit, linkFor(habit))).toEqual([])
  })
  it('deduplicates real practice days, retains weekly history across Mondays and honors manual annual close', () => {
    expect(goalProgress(habit, series, [], day).count).toBe(0)
    expect(weekOf(day)[0]).toBe('2026-12-14')
    const completed = series.slice(0, 3).map(e => withCompletion(e, true))
    const manual = [practice(day), practice('2025-12-01')]
    expect(goalProgress(habit, completed, manual, day)).toMatchObject({ count: 3, done: false, periods: 1 })
    expect(goalProgress(habit, completed.slice(0, 2), manual, day)).toMatchObject({ count: 3 })
    expect(goalProgress(habit, completed, manual, '2026-12-21')).toMatchObject({ count: 0, periods: 1 })
    expect(goalProgress({ ...habit, finished: true }, completed, [], day).done).toBe(true)
    expect(goalProgress({ ...habit, period: 'month' }, completed, [practice('2026-12-22')], day).count).toBe(4)
  })
  it('uses only the chosen final step and preserves practice on detach', () => {
    const goal = { ...habit, kind: 'once' as const }
    const prep = withCompletion({ ...series[0]!, goalLink: linkFor(goal) }, true)
    expect(goalProgress(goal, [prep], [], day).done).toBe(false)
    const finish = { ...prep, goalLink: { ...prep.goalLink!, count: true } }
    expect(goalProgress(goal, [finish], [], day).done).toBe(true)
    expect(goalProgress(goal, [withCompletion(finish, false)], [], day).done).toBe(false)
    expect(goalProgress(goal, [], [detachPractice(finish, [goal])!], day).done).toBe(true)
  })
  it('counts only actual measured quantities and replaces the same event contribution', () => {
    const goal = { ...habit, kind: 'amount' as const, target: 2, unit: '권' }
    const reading = withCompletion(series[0]!, true)
    expect(goalProgress(goal, [reading], [], day).amount).toBe(0)
    const done = withCompletion(reading, true, 1.5)
    expect(goalProgress(goal, [done], [practice(day)], day)).toMatchObject({ amount: 2.5, done: true })
    expect(goalProgress(goal, [withCompletion(done, true, .5)], [practice(day)], day)).toMatchObject({ amount: 1.5, done: false })
    expect(goalProgress(goal, [withCompletion(done, false)], [], day).amount).toBe(0)
    const reopened = withCompletion(done, false, undefined, 'amount')
    expect(reopened.goalLink).toEqual({ goalId: goal.id, count: false })
    expect(withCompletion(reopened, false, undefined, 'habit').goalLink?.count).toBe(true)
  })
  it('changes future slots without overwriting completed dates or individual comments', () => {
    const first = series[1]!, events = [...series]
    events[2] = withCompletion(events[2]!, true)
    events[3] = { ...events[3]!, comment: '준비' }
    const updates = editSeries(events, first, { ...first, title: '연습', startTime: '13:00', comment: '이번만' })
    expect(updates.map(e => e.date)).toEqual([first.date, '2026-12-21', '2026-12-23'])
    expect(updates[1]).toMatchObject({ title: '연습', startTime: '13:00', comment: '준비' })
  })
})
describe('24-hour timetable', () => {
  it('places midnight at the top and runs clockwise with 15-minute snapping', () => {
    for (const time of [0, 360, 720, 840, 900, 1080, 1425]) {
      const [x,y] = point(time, 127)
      expect(minuteAt(x-160, y-160)).toBe(time)
    }
    expect(point(0, 127)).toEqual([160,33])
    expect(point(360, 127)).toEqual([287,160])
    expect(clockTime(15)).toBe('00:15')
    expect(sector(0, 800, 70, 127)).toContain('0 1 1')
  })
  it('lays out collisions, leaves gaps empty and excludes incomplete times from the dial', () => {
    const timed = (startTime: string, endTime: string | null) => ({ ...newCalendarEvent(day), startTime, endTime })
    const segments = timeSegments([newCalendarEvent(day),timed('05:00',null),timed('09:00','11:00'),timed('09:30','10:00'),timed('10:00','10:30'),timed('11:00','12:00')])
    expect(segments.map(segment => [segment.lane, segment.lanes])).toEqual([[0,2],[1,2],[1,2],[0,1]])
  })
})
