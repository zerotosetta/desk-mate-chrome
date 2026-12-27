import { useState } from 'react'
import type { Workspace } from './useWorkspace'
import type { CalendarEvent, Goal } from '../types'
import { useLocalDay } from './useLocalDay'
import { dateKey } from '../lib/calendar'
import { goalProgress, inYear, yearOf } from '../lib/goals'
import { clockTime } from '../lib/timetable'

export function usePlanner(workspace: Workspace) {
  const clock = useLocalDay()
  const today = dateKey(clock)
  const now = clock.getHours() * 60 + clock.getMinutes()
  const [date, setDate] = useState('')
  const [chosenYear, setYear] = useState<number>()
  const [picked, setPicked] = useState<{ goalId?: string; eventId?: string }>({})
  const day = date || today
  const year = chosenYear ?? yearOf(today)
  const events = workspace.events.filter(e => e.date === day)
  const time = clockTime(now)
  const current = day === today ? events.find(e => e.startTime && e.endTime && e.startTime <= time && e.endTime > time) : undefined
  const selected = events.find(e => e.id === picked.eventId) ??
    (picked.goalId ? events.find(e => e.goalLink?.goalId === picked.goalId) : current ?? events.find(e => !e.completedAt && (day !== today || (e.startTime ?? '') >= time)) ?? events[0])
  const activeId = selected?.goalLink?.goalId ?? picked.goalId
  const goals = workspace.goals.filter(g => g.year === year).map(g => goalProgress(g, workspace.events, workspace.goalLogs, inYear(year, today)))
  const active = goals.find(g => g.goal.id === activeId)
  function chooseDay(key: string) {
    setPicked({})
    setDate(key === today ? '' : key)
    setYear(yearOf(key) === yearOf(today) ? undefined : yearOf(key))
  }
  function chooseEvent(event: CalendarEvent) {
    chooseDay(event.date)
    setPicked({ eventId: event.id })
  }
  function chooseGoal(goal: Goal, event?: CalendarEvent) {
    const linked = workspace.events.filter(e => e.goalLink?.goalId === goal.id)
    const next = event ?? linked.find(e => e.date === today && e.completedAt == null) ??
      linked.find(e => e.date === today) ?? linked.find(e => e.date >= today && e.completedAt == null) ?? linked.at(-1)
    if (next) chooseEvent(next)
    else {
      chooseDay(inYear(goal.year, today))
      setPicked({ goalId: goal.id })
    }
  }
  function chooseYear(value: number) {
    chooseDay(inYear(value, today))
  }
  return { today, now, day, year, events, selected, active, goals, chooseDay, chooseEvent, chooseGoal, chooseYear }
}
export type Planner = ReturnType<typeof usePlanner>
