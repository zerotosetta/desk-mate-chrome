import type { CalendarEvent, Goal, GoalKind, GoalLink, GoalLog, GoalPeriod } from '../types'
import { dateKey, isDateKey, isTime, localDate, newCalendarEvent, shiftDay } from './calendar'

export const GOAL_KINDS: Record<GoalKind, string> = { once: '한 번 하기', habit: '꾸준히 하기', amount: '누적하기' }
export const PERIODS: Record<GoalPeriod, string> = { day: '매일', week: '매주', month: '매월' }
export const PERIOD_LABELS: Record<GoalPeriod, string> = { day: '오늘', week: '이번 주', month: '이번 달' }
export const DAYS = ['월', '화', '수', '목', '금', '토', '일']
export const weekday = (day: string) => (localDate(day).getDay() + 6) % 7
export const weekOf = (day: string) => DAYS.map((_, i) => shiftDay(day, i - weekday(day)))
export const shortDate = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(-2))}일`
export const yearOf = (day: string) => Number(day.slice(0, 4))
export const inYear = (year: number, day: string) => year === yearOf(day) ? day : year < yearOf(day) ? year + '-12-31' : year + '-01-01'
export const maxDays = { day: 1, week: 7, month: 31 }
const idValid = (id: unknown) => typeof id === 'string' && id.length > 0 && id.length <= 100
export const validAmount = (amount: number) => Number.isFinite(amount) && amount > 0 && amount <= 1e9

export function isGoal(value: unknown): value is Goal {
  if (!value || typeof value !== 'object') return false
  const g = value as Goal
  return idValid(g.id) && typeof g.title === 'string' && !!g.title.trim() && g.title.length <= 100 &&
    Number.isInteger(g.year) && g.year >= 1000 && g.year <= 9999 && Object.hasOwn(GOAL_KINDS, g.kind) &&
    Object.hasOwn(PERIODS, g.period) && validAmount(g.target) &&
    (g.kind !== 'habit' || (Number.isInteger(g.target) && g.target <= maxDays[g.period])) &&
    typeof g.unit === 'string' && !!g.unit.trim() && g.unit.length <= 12 &&
    (g.due === null || (isDateKey(g.due) && yearOf(g.due) === g.year)) &&
    typeof g.finished === 'boolean' && Number.isFinite(g.createdAt)
}
export function isGoalLog(value: unknown): value is GoalLog {
  if (!value || typeof value !== 'object') return false
  const log = value as GoalLog
  return idValid(log.id) && idValid(log.goalId) && isDateKey(log.date) && validAmount(log.amount)
}
export function newGoal(year: number): Goal {
  return { id: crypto.randomUUID(), year, title: '', kind: 'once', period: 'week', target: 1, unit: '회', due: null, finished: false, createdAt: Date.now() }
}

export function linkFor(goal: Goal, completed = false): GoalLink {
  return { goalId: goal.id, count: !completed && goal.kind === 'habit' }
}

export function withCompletion(event: CalendarEvent, done: boolean, amount?: number, kind?: GoalKind): CalendarEvent {
  const goalLink = event.goalLink
  const now = Date.now()
  const updated = { ...event, completedAt: done ? event.completedAt ?? now : null, updatedAt: now }
  if (!goalLink) return updated
  if (done && amount !== undefined) updated.goalLink = { ...goalLink, amount, count: true }
  if (!done) updated.goalLink = { goalId: goalLink.goalId, count: kind === 'habit' ? true : kind === 'amount' ? false : goalLink.count }
  return updated
}

// Linked practice is derived from the calendar item, never copied on completion.
export type Practice = GoalLog & { event?: CalendarEvent }
export function eventPractice(event: CalendarEvent, goal: Goal): Practice | null {
  const link = event.goalLink
  if (event.completedAt == null || !link?.count || link.goalId !== goal.id) return null
  const date = link.date ?? event.date
  const amount = goal.kind === 'amount' ? link.amount : 1
  if (!isDateKey(date) || yearOf(date) !== goal.year || !amount || !validAmount(amount)) return null
  return { id: event.id, goalId: goal.id, date, amount, event }
}
export function detachPractice(event: CalendarEvent, goals: Goal[]): GoalLog | undefined {
  const goal = goals.find(item => item.id === event.goalLink?.goalId)
  const record = goal && eventPractice(event, goal)
  if (record) return { id: crypto.randomUUID(), goalId: record.goalId, date: record.date, amount: record.amount }
}
function periodStart(period: GoalPeriod, day: string) {
  return period === 'day' ? day : period === 'week' ? shiftDay(day, -weekday(day)) : day.slice(0, 7)
}
export function goalProgress(goal: Goal, events: CalendarEvent[], logs: GoalLog[], day: string) {
  const linked = events.filter(event => event.goalLink?.goalId === goal.id)
  const records: Practice[] = logs.filter(log => log.goalId === goal.id && yearOf(log.date) === goal.year)
  for (const event of linked) {
    const record = eventPractice(event, goal)
    if (record) records.push(record)
  }
  records.sort((a, b) => b.date.localeCompare(a.date))
  const dates = new Set(records.map(log => log.date))
  const counts = new Map<string, number>()
  for (const date of dates) {
    const key = periodStart(goal.period, date)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const periods = [...counts.values()].filter(count => count >= goal.target).length
  const count = counts.get(periodStart(goal.period, day)) ?? 0
  const amount = Number(records.reduce((total, log) => total + log.amount, 0).toFixed(6))
  const done = goal.kind === 'once' ? records.length > 0 : goal.kind === 'habit' ? goal.finished : amount >= goal.target
  const next = linked.find(event => event.date >= day && event.completedAt == null)
  const label = goal.kind === 'habit' ? `${PERIOD_LABELS[goal.period]} ${count} / ${goal.target}일${count >= goal.target ? ' 달성' : ''}`
    : goal.kind === 'amount' ? `${amount} / ${goal.target}${goal.unit}`
    : done ? `${shortDate(records[records.length - 1]!.date)} 달성` : next ? `한 번 하기 · ${shortDate(next.date)}` : goal.due ? `${shortDate(goal.due)}까지` : '한 번 하기'
  return { goal, records, dates, count, periods, amount, done, next, linked, label }
}
export type GoalProgress = ReturnType<typeof goalProgress>

export interface Schedule { from: string; until: string; start: string; end: string; days: number[]; repeat: boolean }
export function scheduleDates(plan: Schedule): string[] {
  const { from, until, days, repeat } = plan
  if (!isDateKey(from)) return []
  if (!repeat) return [from]
  if (!isDateKey(until) || yearOf(from) !== yearOf(until) || !days.length) return []
  const dates: string[] = []
  const date = localDate(from)
  for (let i = 0; i < 366 && dateKey(date) <= until; i++, date.setDate(date.getDate() + 1)) {
    if (days.includes((date.getDay() + 6) % 7)) dates.push(dateKey(date))
    if (dateKey(date) === until) break
  }
  return dates
}
export function plannedEvents(plan: Schedule, goal: Goal, link: GoalLink): CalendarEvent[] {
  if (!isTime(plan.start) || !isTime(plan.end) || plan.start >= plan.end) return []
  const seriesId = plan.repeat ? crypto.randomUUID() : undefined
  return scheduleDates(plan).map(date => ({
    ...newCalendarEvent(date), title: goal.title, startTime: plan.start, endTime: plan.end, color: 'sage' as const,
    goalLink: link, seriesId,
  }))
}

// Apply changed schedule fields only. Each occurrence keeps its own date, notes and completion.
export function editSeries(events: CalendarEvent[], original: CalendarEvent, draft: CalendarEvent) {
  const result = [draft]
  if (!original.seriesId) return result
  for (const event of events) {
    if (event.seriesId !== original.seriesId || event.date < original.date || event.id === original.id || event.completedAt != null) continue
    const next = { ...event, updatedAt: draft.updatedAt }
    if (original.title !== draft.title) next.title = draft.title
    if (original.startTime !== draft.startTime || original.endTime !== draft.endTime) {
      next.startTime = draft.startTime
      next.endTime = draft.endTime
    }
    if (original.color !== draft.color) next.color = draft.color
    if (original.showDDay !== draft.showDDay) next.showDDay = draft.showDDay
    if (original.goalLink?.goalId !== draft.goalLink?.goalId || original.goalLink?.count !== draft.goalLink?.count) {
      next.goalLink = draft.goalLink ? { goalId: draft.goalLink.goalId, count: draft.goalLink.count } : undefined
    }
    result.push(next)
  }
  return result
}
