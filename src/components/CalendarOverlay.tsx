import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { CalendarEvent } from '../types'
import { useLocalDay } from '../hooks/useLocalDay'
import { dateKey, dateLabel, localDate, monthDays, monthKey, shiftDay, shiftMonth } from '../lib/calendar'
import { EventDialog } from './EventDialog'
import { CalendarGlassFilter } from './CalendarGlassFilter'
import { BASE_DESIGN } from '../lib/themes'

export function CalendarOverlay({ workspace }: { workspace: Workspace }) {
  const today = dateKey(useLocalDay())
  const [month, setMonth] = useState(() => monthKey(today))
  const [focusDate, setFocusDate] = useState(today)
  const [opened, setOpened] = useState<{ date: string; startNew: boolean } | null>(null)
  const previousToday = useRef(today)
  const pendingFocus = useRef(false)
  const daysRoot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (today === previousToday.current) return
    const previous = previousToday.current
    setMonth(current => current === monthKey(previous) ? monthKey(today) : current)
    setFocusDate(current => current === previous ? today : current)
    previousToday.current = today
  }, [today])
  useLayoutEffect(() => {
    if (pendingFocus.current) { daysRoot.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDate}"]`)?.focus(); pendingFocus.current = false }
  }, [focusDate, month])
  const byDate = new Map<string, CalendarEvent[]>()
  for (const event of workspace.events) byDate.set(event.date, [...(byDate.get(event.date) ?? []), event])
  const todayEvents = byDate.get(today) ?? []
  const days = monthDays(month)
  const tabbableDate = days.includes(focusDate) ? focusDate : month
  function navigateMonth(amount: number) { const next = shiftMonth(month, amount); setMonth(next); setFocusDate(next) }
  function navigateDay(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    const weekday = localDate(date).getDay()
    const amount = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday }[event.key]
    if (amount === undefined && event.key !== 'PageUp' && event.key !== 'PageDown') return
    event.preventDefault()
    const next = amount === undefined ? shiftMonth(date, event.key === 'PageUp' ? -1 : 1) : shiftDay(date, amount)
    pendingFocus.current = true; setFocusDate(next); setMonth(monthKey(next))
  }
  return <>
    <section className="hero-calendar" aria-label="미니 달력">
      <div className="calendar-month-heading"><h2>{localDate(month).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })}</h2><div><button className="icon-button" aria-label="이전 달" disabled={shiftMonth(month, -1) === month} onClick={() => navigateMonth(-1)}><ChevronLeft size={16} /></button><button className="icon-button" aria-label="다음 달" disabled={shiftMonth(month, 1) === month} onClick={() => navigateMonth(1)}><ChevronRight size={16} /></button></div></div>
      <div className="calendar-weekdays" aria-hidden="true">{['일', '월', '화', '수', '목', '금', '토'].map((day, index) => <span key={day} className={index === 0 ? 'calendar-sunday' : index === 6 ? 'calendar-saturday' : undefined}>{day}</span>)}</div>
      <div ref={daysRoot} className="calendar-days" role="group" aria-label="날짜 선택">{days.map((date, index) => date ? <button key={date} data-date={date} className={`calendar-date ${index % 7 === 0 ? 'calendar-sunday' : index % 7 === 6 ? 'calendar-saturday' : ''} ${monthKey(date) !== month ? 'outside-month' : ''} ${date === today ? 'is-today' : ''}`} aria-label={`${dateLabel(date)}${date === today ? ', 오늘' : ''}, 일정 ${byDate.get(date)?.length ?? 0}개`} aria-current={date === today ? 'date' : undefined} tabIndex={date === tabbableDate ? 0 : -1} disabled={!workspace.ready} onFocus={() => setFocusDate(date)} onKeyDown={event => navigateDay(event, date)} onClick={() => setOpened({ date, startNew: false })}>
        <span>{localDate(date).getDate()}</span><span className="calendar-date-dots" aria-hidden="true">{(byDate.get(date) ?? []).slice(0, 3).map(event => <i key={event.id} className={`event-marker event-${event.color}`} />)}</span>
      </button> : <span key={`empty-${index}`} />)}</div>
      <div className="calendar-mini-footer"><button className="calendar-today" onClick={() => { setMonth(monthKey(today)); setFocusDate(today); setOpened({ date: today, startNew: false }) }} disabled={!workspace.ready}>오늘 일정 <strong>{todayEvents.length}</strong></button><button className="calendar-add" aria-label="새 일정 추가" onClick={() => setOpened({ date: today, startNew: true })} disabled={!workspace.ready}><Plus size={13} />일정</button></div>
      <CalendarGlassFilter blur={workspace.activeTheme?.design.calendarBlur ?? BASE_DESIGN.calendarBlur} />
    </section>
    {opened && <EventDialog initialDate={opened.date} startNew={opened.startNew} workspace={workspace} onClose={() => setOpened(null)} />}
  </>
}
