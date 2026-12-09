import { useEffect, useRef, useState } from 'react'
import { Check, LoaderCircle, MessageSquare, Plus, Trash2, Undo2 } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { CalendarEvent, EventColor } from '../types'
import { useLocalDay } from '../hooks/useLocalDay'
import { dateKey, dateLabel, eventTime, isDateKey, isTime, newCalendarEvent } from '../lib/calendar'
import { dDayDescription, dDayLabel, daysUntil } from '../lib/dday'
import { Dialog } from './Dialog'

const colors: { id: EventColor; name: string }[] = [{ id: 'blue', name: '파랑' }, { id: 'sage', name: '초록' }, { id: 'rose', name: '분홍' }]

export function EventDialog({ initialDate, initialEventId, startNew, workspace, onClose }: { initialDate: string; initialEventId?: string; startNew: boolean; workspace: Workspace; onClose: () => void }) {
  const today = dateKey(useLocalDay())
  const [selectedDate, setSelectedDate] = useState(initialDate)
  const initialEvents = workspace.events.filter(event => event.date === initialDate)
  const [draft, setDraft] = useState<CalendarEvent | null>(() => initialEvents.find(event => event.id === initialEventId) ?? (startNew || !initialEvents.length ? newCalendarEvent(initialDate) : null))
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
      if (!await workspace.saveEvent({ ...draft, title: draft.title.trim(), description: draft.description.trim(), comment: (draft.comment ?? '').trim(), updatedAt: Date.now() })) { setError('저장하지 못했어요. 입력한 내용을 유지했으니 다시 저장해 주세요.'); return }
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
    {events.length > 0 && <ul className="calendar-agenda">{events.map(event => <li key={event.id} className={`calendar-event event-${event.color} ${event.completedAt != null ? 'is-completed' : ''}`}>
      <button className="calendar-event-edit" aria-label={`${event.title} 일정 수정`} disabled={busy} onClick={() => { setDraft({ ...event }); setError(''); setNotice('') }}><span className="event-marker" aria-hidden="true" /><span><span className="calendar-event-time">{eventTime(event)}{event.completedAt != null && <span className="calendar-completed-label"><Check size={12} aria-hidden="true" />완료</span>}</span><strong>{event.title}</strong>{event.description && <span className="calendar-event-description">{event.description}</span>}{event.comment && <span className="calendar-event-comment"><MessageSquare size={12} aria-hidden="true" /><span>{event.comment}</span></span>}</span></button>
      <button className="icon-button" aria-label={`${event.title} 일정 삭제`} title="일정 삭제" disabled={busy} onClick={() => void remove(event)}><Trash2 size={15} /></button>
    </li>)}</ul>}
    {deleted && <div className="calendar-undo" role="status"><span>{deleted.title}</span><button disabled={busy} onClick={() => void undo()}><Undo2 size={13} />삭제 취소</button></div>}
    {draft && <form className="calendar-event-form" onSubmit={event => { event.preventDefault(); void save() }}>
      <h3>{editing ? '일정 수정' : '새 일정'}</h3>
      <label>일정 제목<input ref={titleInput} value={draft.title} onChange={event => change({ title: event.target.value })} maxLength={120} placeholder="어떤 하루를 계획하고 있나요?" disabled={busy} required /></label>
      <div className="calendar-form-row"><label>일정 날짜<input type="date" value={draft.date} min="0001-01-01" max="9999-12-31" onChange={event => change({ date: event.target.value })} disabled={busy} required /></label><label className="calendar-all-day"><input type="checkbox" checked={draft.startTime === null} onChange={event => change(event.target.checked ? { startTime: null, endTime: null } : { startTime: '09:00', endTime: null })} disabled={busy} />종일 일정</label></div>
      <div className="calendar-dday-option"><label><input type="checkbox" checked={draft.showDDay === true} onChange={event => change({ showDDay: event.target.checked })} disabled={busy} />D-day 표시</label><span>{draft.showDDay && isDateKey(draft.date) ? `${dDayLabel(daysUntil(draft.date, today))} · ${dDayDescription(daysUntil(draft.date, today))}` : '체크하면 이 일정이 D-day 카드에 함께 보여요'}</span></div>
      {draft.startTime !== null && <div className="calendar-form-row"><label>시작 시간<input type="time" value={draft.startTime} onChange={event => change({ startTime: event.target.value })} disabled={busy} required /></label><label>종료 시간 (선택)<input type="time" value={draft.endTime ?? ''} onChange={event => change({ endTime: event.target.value || null })} disabled={busy} /></label></div>}
      <label>일정 메모 (선택)<textarea value={draft.description} onChange={event => change({ description: event.target.value })} placeholder="장소나 기억할 내용을 적어 두세요" maxLength={1000} rows={3} disabled={busy} /></label>
      <fieldset className="calendar-progress"><legend>진행 상태와 코멘트</legend><div className="calendar-completion-row"><label><input type="checkbox" checked={draft.completedAt != null} onChange={event => change({ completedAt: event.target.checked ? Date.now() : null })} disabled={busy} />일정 완료</label><span>{draft.completedAt != null ? `${new Date(draft.completedAt).toLocaleDateString('ko-KR')} 완료` : '끝낸 일정은 완료로 표시해 두세요'}</span></div><label>일정 코멘트 (선택)<textarea value={draft.comment ?? ''} onChange={event => change({ comment: event.target.value })} placeholder="진행 상황이나 마친 뒤의 이야기를 남겨 보세요" maxLength={1000} rows={3} disabled={busy} /></label></fieldset>
      <fieldset className="calendar-colors"><legend>일정 색상</legend>{colors.map(color => <button type="button" key={color.id} className={`calendar-color event-${color.id}`} aria-label={`${color.name} 일정 색상`} aria-pressed={draft.color === color.id} disabled={busy} onClick={() => change({ color: color.id })}><span className="event-marker" aria-hidden="true" />{color.name}{draft.color === color.id && <Check size={12} />}</button>)}</fieldset>
      <div className="calendar-form-actions"><button type="button" className="text-button" disabled={busy} onClick={() => { setDraft(null); setError('') }}>편집 취소</button><button className="primary-button" type="submit" disabled={busy || !workspace.ready}>{busy ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />}일정 저장</button></div>
    </form>}
    {error && <p className="inline-error" role="alert">{error}</p>}
    {!error && notice && <p className="calendar-notice" role="status">{notice}</p>}
    <footer className="dialog-footer"><span>같은 Chrome 프로필의 새 탭에 함께 반영돼요</span><button className="secondary-button" disabled={busy} onClick={onClose}>완료</button></footer>
  </Dialog>
}
