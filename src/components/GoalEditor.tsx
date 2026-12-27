import { useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Link2, Trash2 } from 'lucide-react'
import type { CalendarEvent, Goal, GoalKind, GoalPeriod } from '../types'
import type { Workspace } from '../hooks/useWorkspace'
import { dateLabel, eventTime, isTime, shiftDay } from '../lib/calendar'
import { DAYS, GOAL_KINDS, PERIODS, inYear, isGoal, linkFor, maxDays, plannedEvents, scheduleDates, weekday, yearOf } from '../lib/goals'
import type { Schedule } from '../lib/goals'
import { Dialog } from './Dialog'
import { CreditFields } from './GoalActions'
import { TimeDial } from './TimeDial'

export function GoalEditor({ workspace, initial, today, onClose, onSaved }: {
  workspace: Workspace; initial: Goal; today: string; onClose: () => void; onSaved: (goal: Goal, event?: CalendarEvent) => void
}) {
  const [draft, setDraft] = useState(initial)
  const update = (patch: Partial<Goal>) => setDraft(prev => ({ ...prev, ...patch }))
  const { year, kind } = draft
  const day = inYear(year, today)
  const bounds = { min: year + '-01-01', max: year + '-12-31' }
  const editing = workspace.goals.some(g => g.id === initial.id)
  const linked = workspace.events.filter(e => e.goalLink?.goalId === initial.id)
  const first = linked.find(e => e.date >= day) ?? linked[0]
  const [connected, setConnected] = useState(!!first)
  const [useExisting, setUseExisting] = useState(!!first)
  const [eventId, setEventId] = useState(first?.id ?? '')
  const [link, setLink] = useState(first?.goalLink ?? linkFor(initial))
  const [plan, setPlan] = useState<Schedule>({ from: day, until: bounds.max, start: '14:00', end: '15:00', days: [weekday(day)], repeat: kind === 'habit' })
  const [previewDay, setPreviewDay] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const candidates = workspace.events.filter(e => yearOf(e.date) === year && (!e.goalLink || e.goalLink.goalId === initial.id))
  const existing = useExisting ? candidates.find(e => e.id === eventId) : undefined
  const occurrences = connected && !useExisting ? scheduleDates(plan) : []
  const date = previewDay || existing?.date || occurrences[0] || day
  const preview = workspace.events.filter(e => e.date === date)
  const validTime = isTime(plan.start) && isTime(plan.end) && plan.start < plan.end
  const selected = connected && !useExisting && validTime && occurrences.includes(date)
    ? { id: 'preview', date, title: draft.title || '새 목표', color: 'sage' as const, startTime: plan.start, endTime: plan.end, description: '', updatedAt: 0 }
    : connected && existing?.date === date ? existing : undefined
  if (selected && !useExisting) preview.push(selected)
  const locked = editing && (linked.length > 0 || workspace.goalLogs.some(l => l.goalId === draft.id))
  function schedule(patch: Partial<Schedule>) {
    setPlan(old => ({ ...old, ...patch }))
    setPreviewDay('')
    setError('')
  }
  function selectKind(newKind: GoalKind) {
    const updated = { ...draft, kind: newKind, target: newKind === 'habit' ? 3 : 1, period: 'week' as const, unit: '회', due: null, finished: false }
    setDraft(updated)
    setLink(linkFor(updated, existing?.completedAt != null))
    schedule({ repeat: newKind === 'habit' })
  }
  function selectEvent(id: string) {
    const event = candidates.find(item => item.id === id)
    setEventId(id)
    setPreviewDay('')
    setLink(event?.goalLink ?? linkFor(draft, event?.completedAt != null))
  }
  async function save() {
    if (busy) return
    const goal = { ...draft, title: draft.title.trim(), unit: draft.unit.trim() }
    if (!isGoal(goal)) { setError('목표 이름과 실천 기준을 확인해 주세요.'); return }
    let events: CalendarEvent[] = []
    if (connected && useExisting) {
      if (!existing) { setError('연결할 일정을 선택해 주세요.'); return }
      if (JSON.stringify(link) !== JSON.stringify(existing.goalLink)) events = [{ ...existing, goalLink: link, updatedAt: Date.now() }]
    } else if (connected) {
      if (!validTime) { setError('종료 시간은 시작 시간보다 늦어야 해요.'); return }
      events = plannedEvents(plan, goal, link)
      if (!events.length) { setError('지정한 기간에 해당하는 요일을 선택해 주세요.'); return }
    } else if (linked.length) {
      events = linked.map(event => ({ ...event, goalLink: undefined, updatedAt: Date.now() }))
    }
    setBusy(true)
    if (!await workspace.savePlanner({ goal, events }, false)) {
      setError('목표를 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 시도해 주세요.')
      setBusy(false)
      return
    }
    onSaved(goal, connected ? (existing ?? events[0]) : undefined)
  }
  async function remove() {
    setBusy(true)
    await workspace.savePlanner({ removeGoal: initial.id, removeLogs: workspace.goalLogs.filter(log => log.goalId === initial.id).map(log => log.id),
      events: linked.map(event => ({ ...event, goalLink: undefined, updatedAt: Date.now() })) })
    onClose()
  }
  return <Dialog title="목표 설정" description={`${year}년 · ${editing ? '목표 수정' : '새 목표'}`} onClose={() => { if (!busy) onClose() }} className={`planner-dialog ${connected ? 'with-preview' : ''}`}>
    <div className="goal-editor">
      <form className="planner-form" onSubmit={e => { e.preventDefault(); void save() }}>
        <div className="planner-tabs" role="group" aria-label="목표 유형">
          {(Object.keys(GOAL_KINDS) as GoalKind[]).map(key => <button type="button" key={key} aria-pressed={kind === key} disabled={locked && kind !== key} onClick={() => { if (kind !== key) selectKind(key) }}>{GOAL_KINDS[key]}</button>)}
        </div>
        <label>목표 이름<input autoFocus value={draft.title} required maxLength={100} onChange={e => update({ title: e.target.value })} placeholder={kind === 'once' ? '예) 여권 갱신' : kind === 'habit' ? '예) 기타 연습' : '예) 책 읽기'} /></label>
        {kind === 'once' && <label>목표 기한 (선택)<input type="date" {...bounds} value={draft.due ?? ''} onChange={e => update({ due: e.target.value || null })} /></label>}
        {kind === 'habit' && <>
          <div className="planner-pair"><label>실천 기준<select value={draft.period} onChange={e => {
            const period = e.target.value as GoalPeriod
            update({ period, target: Math.min(draft.target || 1, maxDays[period]) })
          }}>{Object.entries(PERIODS).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
          <label>목표 일수<input type="number" min={1} max={maxDays[draft.period]} required value={draft.target || ''} disabled={draft.period === 'day'} onChange={e => update({ target: Number(e.target.value) })} /></label></div>
          <p>같은 날 여러 번 실천해도 하루로 기록해요.</p>
        </>}
        {kind === 'amount' && <div className="planner-pair"><label>목표량<input type="number" min="0.000001" max="1000000000" step="0.000001" required value={draft.target || ''} onChange={e => update({ target: Number(e.target.value) })} /></label>
          <label>단위<input required maxLength={12} value={draft.unit} onChange={e => update({ unit: e.target.value })} list="goal-units" /></label><datalist id="goal-units">{['회','권','시간','km','쪽'].map(unit => <option key={unit}>{unit}</option>)}</datalist></div>}
        <label className="planner-switch"><Link2 size={18} />시간표에 연결<input type="checkbox" checked={connected} onChange={e => setConnected(e.target.checked)} /></label>
        {!connected && !!linked.length && <p>저장하면 일정 {linked.length}개의 연결을 해제합니다. 일정과 기존 실천 기록은 남아요.</p>}
        {connected && <>
          <div className="planner-tabs">
            <button type="button" aria-pressed={!useExisting} onClick={() => { setUseExisting(false); setLink(linkFor(draft)); setPreviewDay('') }}>새 일정</button>
            <button type="button" aria-pressed={useExisting} onClick={() => { setUseExisting(true); selectEvent(eventId) }}>기존 일정</button>
          </div>
          {useExisting ? <>
            <label>연결할 일정<select required value={eventId} onChange={e => selectEvent(e.target.value)}>
              <option value="">{candidates.length ? '일정 선택' : '연결할 수 있는 일정이 없어요'}</option>
              {candidates.map(event => <option key={event.id} value={event.id}>{event.date.slice(5)} · {eventTime(event)} · {event.title}{event.goalLink ? ' (연결됨)' : ''}{event.completedAt != null ? ' (완료)' : ''}</option>)}
            </select></label>
            {!!linked.length && <p>현재 {linked.length}개 연결됨 · 개별 일정의 시간 변경과 연결 해제는 일정 수정에서 할 수 있어요.</p>}
          </> : <>
            {kind !== 'once' && <label className="planner-check"><input type="checkbox" checked={plan.repeat} onChange={e => schedule({ repeat: e.target.checked })} />매주 반복</label>}
            {plan.repeat && <div className="practice-days" role="group" aria-label="반복 요일">{DAYS.map((name, idx) => <button type="button" key={name} aria-pressed={plan.days.includes(idx)} onClick={() => schedule({ days: plan.days.includes(idx) ? plan.days.filter(d => d !== idx) : [...plan.days, idx].sort() })}>{name}</button>)}</div>}
            <div className="planner-pair"><label>{plan.repeat ? '시작일' : '일정 날짜'}<input type="date" {...bounds} required value={plan.from} onChange={e => schedule({ from: e.target.value })} /></label>
              {plan.repeat && <label>반복 종료일<input type="date" {...bounds} min={plan.from || bounds.min} required value={plan.until} onChange={e => schedule({ until: e.target.value })} /></label>}</div>
            <div className="planner-pair"><label>시작 시간<input type="time" required value={plan.start} onChange={e => schedule({ start: e.target.value })} /></label>
              <label>종료 시간<input type="time" required value={plan.end} onChange={e => schedule({ end: e.target.value })} /></label></div>
          </>}
          <CreditFields goal={draft} link={link} completed={existing?.completedAt != null} onChange={setLink} />
        </>}
        {error && <p className="inline-error" role="alert">{error}</p>}
        {deleting ? <div className="delete-goal"><p>목표와 실천 기록을 삭제할까요? 캘린더 일정은 남습니다.</p>
          <div className="planner-actions"><button type="button" onClick={() => setDeleting(false)}>아니요</button><button type="button" onClick={() => void remove()} disabled={busy}>목표 삭제 확인</button></div></div>
          : <div className="planner-actions">{editing && <button type="button" aria-label="목표 삭제" onClick={() => setDeleting(true)}><Trash2 size={16} /></button>}
          <button type="button" disabled={busy} onClick={onClose}>취소</button><button className="primary-button" disabled={busy}>목표 저장</button></div>}
      </form>
      {connected && <aside className="schedule-preview">
        <h3><Clock size={19} />원형 시간표 <small>미리보기</small></h3>
        <div className="plan-date">
          <button className="icon-button" aria-label="미리보기 전날" onClick={() => setPreviewDay(shiftDay(date, -1))}><ChevronLeft size={18} /></button>
          <strong>{dateLabel(date).replace(/^\d+년 /, '')}</strong>
          <button className="icon-button" aria-label="미리보기 다음 날" onClick={() => setPreviewDay(shiftDay(date, 1))}><ChevronRight size={18} /></button>
        </div>
        <TimeDial events={preview} selected={selected} onAdjust={useExisting ? undefined : (side, time) => setPlan(prev => ({ ...prev, [side]: time }))} />
        <p>{useExisting ? existing ? `${existing.title} · ${eventTime(existing)}` : '기존 일정을 선택해 주세요.' :
          plan.repeat ? `매주 ${plan.days.map(i => DAYS[i]).join('·')} · 총 ${occurrences.length}회` : '한 번만 등록'}</p>
        {!useExisting && <small>양 끝의 점을 끌어 시간을 조절할 수 있어요.</small>}
      </aside>}
    </div>
  </Dialog>
}
