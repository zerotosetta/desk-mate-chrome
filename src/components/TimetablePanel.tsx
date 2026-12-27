import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Clock, Link2, Pencil, Plus } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { Planner } from '../hooks/usePlanner'
import type { CalendarEvent } from '../types'
import { dateLabel, eventTime, newCalendarEvent, shiftDay } from '../lib/calendar'
import { DAYS, weekOf } from '../lib/goals'
import { clockTime } from '../lib/timetable'
import { AmountDialog } from './GoalActions'
import { EventDialog } from './EventDialog'
import { eventTone } from '../lib/plannerIcons'
import { TimeDial } from './TimeDial'

export function TimetablePanel({ workspace, planner }: { workspace: Workspace; planner: Planner }) {
  const { day, today, now, active, selected, events, chooseDay, chooseEvent } = planner
  const [expanded, setExpanded] = useState(false)
  const [draft, setDraft] = useState<CalendarEvent>()
  const [quantity, setQuantity] = useState<CalendarEvent>()
  const quantityGoal = workspace.goals.find(goal => goal.id === quantity?.goalLink?.goalId)
  const goal = active?.goal
  const completed = selected?.completedAt != null
  const connected = goal && selected?.goalLink?.goalId === goal.id
  function add(start: number) {
    const event = newCalendarEvent(day)
    setDraft({ ...event, startTime: clockTime(start), endTime: clockTime(Math.min(1439, start + 60)) })
  }
  function complete() {
    if (!selected) return
    if (!completed && goal?.kind === 'amount') setQuantity(selected)
    else void workspace.setEventCompleted(selected.id, !completed)
  }
  return <section className="planner-panel timetable-panel" aria-labelledby="timetable-title">
    <div className="section-heading"><h2 id="timetable-title"><Clock size={20} />원형 시간표</h2>
      <button aria-label="시간표 일정 추가" className="text-button" disabled={!workspace.ready} onClick={() => add(day === today ? Math.min(1380, Math.ceil(now / 15) * 15) : 540)}><Plus size={16} />일정 추가</button></div>
    <div className="personal-card planner-card timetable-card">
      <div className="plan-date">
        <button className="icon-button" aria-label="시간표 전날" onClick={() => chooseDay(shiftDay(day, -1))}><ChevronLeft size={19} /></button>
        <button className="date-disclosure" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{day.slice(0, 4) === today.slice(0, 4) ? dateLabel(day).replace(/^\d+년 /, '') : dateLabel(day)}</button>
        <button className="icon-button" aria-label="시간표 다음 날" onClick={() => chooseDay(shiftDay(day, 1))}><ChevronRight size={19} /></button>
        {day !== today && <button className="text-button" onClick={() => chooseDay(today)}>오늘</button>}
      </div>
      {expanded && <div className="timetable-week">
        <div className="practice-days">{weekOf(day).map((key, i) => <button key={i} aria-pressed={day === key} onClick={() => chooseDay(key)}>{DAYS[i]}<span>{Number(key.slice(-2))}</span></button>)}</div>
        <input type="date" aria-label="시간표 날짜" min="1000-01-01" max="9999-12-31" value={day} onChange={e => { if (e.target.validity.valid && e.target.value) chooseDay(e.target.value) }} />
      </div>}
      <div className="timetable-body">
        <TimeDial events={events} selected={selected} now={day === today ? now : undefined} goal={goal} onSelect={chooseEvent} onAdd={add} />
        <div className="timetable-agenda">
          {events.length ? events.map(event => <button key={event.id} className="timetable-entry" aria-pressed={selected?.id === event.id} onClick={() => chooseEvent(event)} onDoubleClick={() => setDraft(event)} title={eventTime(event) + ' · ' + event.title}>
            <i aria-hidden="true" style={{ background: selected?.id === event.id ? 'var(--accent)' : eventTone(event) }} />
            <time>{event.startTime ?? '종일'}</time><span>{event.title}</span>
            {event.completedAt != null ? <Check aria-label="완료" size={14} /> : event.goalLink && <Link2 size={14} aria-label="목표 연결됨" />}
          </button>) : <p>이날은 일정이 없어요.<br />원의 빈 곳을 누르면 그 시간에 일정을 잡을 수 있어요.</p>}
        </div>
      </div>
      <div className="timetable-action" aria-live="polite">
        {selected ? <>
          <div>{connected && <Link2 size={17} />}<span>{connected ? goal.title : selected.title}<small>{eventTime(selected)}{connected && <span className="slot-status"> · {active.label}</span>}</small></span></div>
          <button className="icon-button" aria-label={selected.title + ' 시간표 수정'} title="일정 수정" onClick={() => setDraft(selected)}><Pencil size={16} /></button>
          <button className={completed ? 'secondary-button' : 'primary-button'} onClick={complete}>{completed ? '완료 취소' : connected && (goal.kind !== 'once' || selected.goalLink?.count) ? '실천 완료' : '일정 완료'}</button>
        </> : <span>{goal ? `${goal.title} · 연결된 일정이 없어요.` : '캘린더에 등록한 하루 일정을 함께 표시해요.'}</span>}
      </div>
    </div>
    {draft && <EventDialog initialDate={draft.date} initialDraft={draft} startNew={false} workspace={workspace} onClose={() => setDraft(undefined)} onSaved={event => { chooseEvent(event); setDraft(undefined) }} />}
    {quantity && quantityGoal && <AmountDialog workspace={workspace} event={quantity} goal={quantityGoal} onClose={() => setQuantity(undefined)} />}
  </section>
}
