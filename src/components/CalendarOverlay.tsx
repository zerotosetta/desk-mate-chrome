import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Check, ChevronLeft, ChevronRight, LoaderCircle, Plus, Trash2, Undo2 } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { CalendarEvent, EventColor } from '../types'
import { useLocalDay } from '../hooks/useLocalDay'
import { dateKey, dateLabel, eventTime, isDateKey, isTime, localDate, monthDays, monthKey, newCalendarEvent, shiftDay, shiftMonth } from '../lib/calendar'
import { Dialog } from './Dialog'
import { CalendarGlassFilter } from './CalendarGlassFilter'
import { BASE_DESIGN } from '../lib/themes'

const colors: { id: EventColor; name: string }[] = [{ id: 'blue', name: '파랑' }, { id: 'sage', name: '초록' }, { id: 'rose', name: '분홍' }]

function EventDialog({ initialDate, startNew, workspace, onClose }: { initialDate: string; startNew: boolean; workspace: Workspace; onClose: () => void }) {
  const [selectedDate, setSelectedDate] = useState(initialDate)
  const initialEvents = workspace.events.filter(event => event.date === initialDate)
  const [draft, setDraft] = useState<CalendarEvent | null>(() => startNew || !initialEvents.length ? newCalendarEvent(initialDate) : null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [deleted, setDeleted] = useState<CalendarEvent | null>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const events = workspace.events.filter(event => event.date === selectedDate)
  const editing = !!draft && workspace.events.some(event => event.id === draft.id)

  useEffect(() => { titleInput.current?.focus() }, [draft?.id])
  const change = (patch: Partial<CalendarEvent>) => { setDraft(current => current ? { ...current, ...patch } : null); setError('') }
  async function save() {
    if (!draft || busy) return
    if (!draft.title.trim()) { setError('일정 제목을 입력해 주세요.'); titleInput.current?.focus(); return }
    if (!isDateKey(draft.date)) { setError('올바른 날짜를 선택해 주세요.'); return }
    if (draft.startTime !== null && !isTime(draft.startTime)) { setError('시작 시간을 입력해 주세요.'); return }
    if (draft.endTime !== null && (!isTime(draft.endTime) || !draft.startTime || draft.endTime <= draft.startTime)) { setError('종료 시간은 시작 시간보다 늦어야 해요.'); return }
    setBusy(true); setError('')
    try {
      if (!await workspace.saveEvent({ ...draft, title: draft.title.trim(), description: draft.description.trim(), updatedAt: Date.now() })) { setError('저장하지 못했어요. 입력한 내용을 유지했으니 다시 저장해 주세요.'); return }
      setSelectedDate(draft.date); setDraft(null); setNotice('일정을 저장했어요.')
    } finally { setBusy(false) }
  }
  async function remove(event: CalendarEvent) {
    if (busy) return
    setBusy(true); setError('')
    try {
      setDeleted(event)
      if (!await workspace.deleteEvent(event.id)) { setError('삭제를 저장하지 못했어요. 삭제 취소로 복원하거나 상단에서 다시 시도해 주세요.'); return }
      if (draft?.id === event.id) setDraft(null)
      setNotice('일정을 삭제했어요.')
    } finally { setBusy(false) }
  }
  async function undo() {
    if (!deleted || busy) return
    setBusy(true); setError('')
    try {
      if (!await workspace.saveEvent(deleted)) { setError('복원하지 못했어요. 다시 시도해 주세요.'); return }
      setSelectedDate(deleted.date); setDeleted(null); setNotice('일정을 복원했어요.')
    } finally { setBusy(false) }
  }

  return <Dialog title="일정 관리" description={`${dateLabel(selectedDate)} · 이 Chrome에 저장되는 나의 일정`} className="calendar-dialog" onClose={() => { if (!busy) onClose() }}>
    <div className="calendar-agenda-heading"><h3>{events.length ? `이날의 일정 ${events.length}개` : '아직 일정이 없어요'}</h3><button className="text-button" disabled={busy || !workspace.ready} onClick={() => { setDraft(newCalendarEvent(selectedDate)); setError(''); setNotice('') }}><Plus size={15} />일정 추가</button></div>
    {events.length > 0 && <ul className="calendar-agenda">{events.map(event => <li key={event.id} className={`calendar-event event-${event.color}`}>
      <button className="calendar-event-edit" aria-label={`${event.title} 일정 수정`} disabled={busy} onClick={() => { setDraft({ ...event }); setError(''); setNotice('') }}><span className="event-marker" aria-hidden="true" /><span><span className="calendar-event-time">{eventTime(event)}</span><strong>{event.title}</strong>{event.description && <span className="calendar-event-description">{event.description}</span>}</span></button>
      <button className="icon-button" aria-label={`${event.title} 일정 삭제`} title="일정 삭제" disabled={busy} onClick={() => void remove(event)}><Trash2 size={15} /></button>
    </li>)}</ul>}
    {deleted && <div className="calendar-undo" role="status"><span>{deleted.title}</span><button disabled={busy} onClick={() => void undo()}><Undo2 size={13} />삭제 취소</button></div>}
    {draft && <form className="calendar-event-form" onSubmit={event => { event.preventDefault(); void save() }}>
      <h3>{editing ? '일정 수정' : '새 일정'}</h3>
      <label>일정 제목<input ref={titleInput} value={draft.title} onChange={event => change({ title: event.target.value })} maxLength={120} placeholder="어떤 하루를 계획하고 있나요?" disabled={busy} required /></label>
      <div className="calendar-form-row"><label>일정 날짜<input type="date" value={draft.date} min="0001-01-01" max="9999-12-31" onChange={event => change({ date: event.target.value })} disabled={busy} required /></label><label className="calendar-all-day"><input type="checkbox" checked={draft.startTime === null} onChange={event => change(event.target.checked ? { startTime: null, endTime: null } : { startTime: '09:00', endTime: null })} disabled={busy} />종일 일정</label></div>
      {draft.startTime !== null && <div className="calendar-form-row"><label>시작 시간<input type="time" value={draft.startTime} onChange={event => change({ startTime: event.target.value })} disabled={busy} required /></label><label>종료 시간 (선택)<input type="time" value={draft.endTime ?? ''} onChange={event => change({ endTime: event.target.value || null })} disabled={busy} /></label></div>}
      <label>일정 메모 (선택)<textarea value={draft.description} onChange={event => change({ description: event.target.value })} placeholder="장소나 기억할 내용을 적어 두세요" maxLength={1000} rows={3} disabled={busy} /></label>
      <fieldset className="calendar-colors"><legend>일정 색상</legend>{colors.map(color => <button type="button" key={color.id} className={`calendar-color event-${color.id}`} aria-label={`${color.name} 일정 색상`} aria-pressed={draft.color === color.id} disabled={busy} onClick={() => change({ color: color.id })}><span className="event-marker" aria-hidden="true" />{color.name}{draft.color === color.id && <Check size={12} />}</button>)}</fieldset>
      <div className="calendar-form-actions"><button type="button" className="text-button" disabled={busy} onClick={() => { setDraft(null); setError('') }}>편집 취소</button><button className="primary-button" type="submit" disabled={busy || !workspace.ready}>{busy ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />}일정 저장</button></div>
    </form>}
    {error && <p className="inline-error" role="alert">{error}</p>}
    {!error && notice && <p className="calendar-notice" role="status">{notice}</p>}
    <footer className="dialog-footer"><span>같은 Chrome 프로필의 새 탭에 함께 반영돼요</span><button className="secondary-button" disabled={busy} onClick={onClose}>완료</button></footer>
  </Dialog>
}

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
