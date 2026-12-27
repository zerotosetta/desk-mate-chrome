import { useState } from 'react'
import { Check, ChevronDown, Flag, Link2, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { Planner } from '../hooks/usePlanner'
import type { Goal } from '../types'
import { eventTime } from '../lib/calendar'
import { DAYS, inYear, newGoal, shortDate, validAmount, weekOf, yearOf } from '../lib/goals'
import type { GoalProgress, Practice } from '../lib/goals'
import { GoalEditor } from './GoalEditor'
import { plannerIcon } from '../lib/plannerIcons'
import { Dialog } from './Dialog'

function PracticeDialog({ workspace, progress, today, onClose }: {
  workspace: Workspace; progress: GoalProgress; today: string; onClose: () => void
}) {
  const { goal, records, linked, periods, label } = progress
  const [editing, setEditing] = useState<Practice>()
  const [day, setDay] = useState(inYear(goal.year, today))
  const [amount, setAmount] = useState('')
  const [source, setSource] = useState<string>()
  const [busy, setBusy] = useState(false)
  const matches = linked.filter(e => e.date === day && (e.completedAt == null || (goal.kind === 'amount' && !e.goalLink?.amount)))
  const event = editing ? editing.event : source === undefined ? matches[0] : matches.find(e => e.id === source)
  const duplicate = goal.kind === 'habit' && records.some(record => record.id !== editing?.id && record.date === day)
  const quantity = goal.kind === 'amount'
  const interval = { day: '일', week: '주', month: '개월' }[goal.period]
  async function save() {
    const value = quantity ? Number(amount) : 1
    if (!validAmount(value) || !day || busy) return
    setBusy(true)
    if (event && event.goalLink) {
      await workspace.saveEvent({ ...event, completedAt: event.completedAt ?? Date.now(), updatedAt: Date.now(),
        goalLink: { goalId: goal.id, count: true, date: day, amount: quantity ? value : undefined } })
    } else {
      await workspace.savePlanner({ logs: [{ id: editing?.id ?? crypto.randomUUID(), goalId: goal.id, date: day, amount: value }] })
    }
    onClose()
  }
  async function remove(log: Practice) {
    setBusy(true)
    if (log.event) await workspace.setEventCompleted(log.event.id, false)
    else await workspace.savePlanner({ removeLogs: [log.id] })
    setBusy(false)
    setEditing(undefined); setAmount(''); setSource(undefined)
  }
  return <Dialog title={goal.title} description={`${goal.year}년 · ${label}`} onClose={onClose} className="planner-dialog">
    {goal.kind === 'habit' && <div className="practice-summary"><span>올해 {periods}{interval} 달성 · 총 {progress.dates.size}일 실천</span>
      <button type="button" onClick={() => void workspace.savePlanner({ goal: { ...goal, finished: !goal.finished } })}>{goal.finished ? '다시 진행하기' : '올해 목표 마치기'}</button></div>}
    {(goal.kind !== 'once' || editing) && <form className="planner-form" onSubmit={e => { e.preventDefault(); void save() }}>
      <div className="planner-pair"><label>실천일<input type="date" min={goal.year + '-01-01'} max={goal.year + '-12-31'} value={day} required onChange={e => { setDay(e.target.value); setSource(undefined) }} /></label>
        {quantity && <label>실천 수량 ({goal.unit})<input type="number" required value={amount} step="0.000001" min="0.000001" max="1000000000" onChange={e => setAmount(e.target.value)} /></label>}</div>
      {!editing && !!matches.length && <label>기록 방법<select value={event?.id ?? ''} onChange={e => setSource(e.target.value)}>
        {matches.map(item => <option value={item.id} key={item.id}>{eventTime(item)} · {item.title} 일정 완료</option>)}<option value="">직접 기록</option></select></label>}
      {duplicate && <p>이미 실천한 날이에요. 일수는 한 번만 반영돼요.</p>}
      <div className="planner-actions"><button type="button" onClick={onClose}>취소</button>
        <button disabled={busy || (duplicate && !event && !editing)} className="primary-button">{editing ? '기록 수정' : '실천 기록'}</button></div>
    </form>}
    <div className="practice-history"><h3>실천 기록 {records.length}건</h3>
      {records.some(record => record.event) && <p>연결된 기록을 취소하면 해당 일정도 미완료로 돌아가요.</p>}
      {records.map(record => <div key={record.id} className="practice-entry">
        <span>{shortDate(record.date)} · {record.event ? record.event.title : '직접 기록'}{quantity && <b>　{record.amount}{goal.unit}</b>}</span>
        <button className="icon-button" aria-label={record.date + ' 실천 기록 수정'} disabled={busy} onClick={() => {
          setEditing(record); setDay(record.date); setAmount(String(record.amount))
        }}><Pencil size={14} /></button>
        <button className="icon-button" aria-label={record.date + ' 실천 기록 취소'} disabled={busy} onClick={() => void remove(record)}><Trash2 size={14} /></button>
      </div>)}
    </div>
  </Dialog>
}

export function GoalsPanel({ workspace, planner }: { workspace: Workspace; planner: Planner }) {
  const { year, goals, today, active } = planner
  const [editing, setEditing] = useState<Goal>()
  const [recordId, setRecordId] = useState('')
  const progress = goals.find(info => info.goal.id === recordId)
  const years = [...new Set([year, ...workspace.goals.map(g => g.year), ...Array.from({ length: 11 }, (_, i) => yearOf(today) + i - 5)])].sort((a,b) => a - b)
  function toggle(info: GoalProgress) {
    const { records, goal, done } = info
    if (done) {
      if (records.length > 1) { setRecordId(goal.id); return }
      const record = records[0]!
      if (record.event) void workspace.setEventCompleted(record.event.id, false)
      else void workspace.savePlanner({ removeLogs: [record.id] })
    } else {
      const task = info.linked.find(e => e.date === today && e.goalLink?.count && e.completedAt == null)
      if (task) void workspace.setEventCompleted(task.id, true)
      else void workspace.savePlanner({ logs: [{ id: crypto.randomUUID(), goalId: goal.id, date: inYear(year, today), amount: 1 }] })
    }
  }
  return <section className="planner-panel goals-panel" aria-labelledby="goals-title">
    <div className="section-heading"><h2 id="goals-title"><Flag size={20} />올해의 목표</h2>
      <button className="text-button" disabled={!workspace.ready} onClick={() => setEditing(newGoal(year))}><Plus size={16} />목표 추가</button></div>
    <div className="personal-card planner-card goals-card">
      <div className="goal-summary"><label>{year}<ChevronDown size={19} />
        <select aria-label="목표 연도" value={year} onChange={e => planner.chooseYear(Number(e.target.value))}>{years.map(y => <option key={y} value={y}>{y}년</option>)}</select>
      </label><span aria-live="polite">{goals.length}개 중 <b>{goals.filter(item => item.done).length}개 달성</b></span></div>
      {!goals.length ? <div className="planner-empty"><Flag size={34} strokeWidth={1.35} />
        <strong>올해 이루고 싶은 일이 있나요?</strong><p>한 번의 도전도, 매주 이어갈 습관도 좋아요.</p>
        <button className="secondary-button" disabled={!workspace.ready} onClick={() => setEditing(newGoal(year))}><Plus size={15} />첫 목표 세우기</button>
      </div> :
      <div className="goal-list panel-scroll-region">
        {goals.map(info => {
          const { goal, done, label, dates, amount, linked } = info
          const Icon = plannerIcon(goal.title, done)
          return <div key={goal.id} className={`goal-item goal-${goal.kind} ${done ? 'is-achieved' : ''} ${active?.goal.id === goal.id ? 'is-selected' : ''}`}>
            <button className="goal-main" aria-label={goal.title + ' 선택'} aria-pressed={active?.goal.id === goal.id} onClick={() => planner.chooseGoal(goal)}>
              <span className="goal-symbol"><Icon size={25} strokeWidth={1.55} /></span>
              <span className="goal-copy"><span className="goal-line"><strong>{goal.title}{!!linked.length && <Link2 size={15} aria-label="일정 연결됨" />}</strong>
                <span>{label}{done && goal.kind !== 'once' && ' · 연간 달성'}</span></span>
                {goal.kind === 'habit' && <span className="goal-week">{weekOf(inYear(year, today)).map((day, i) => <span key={i} aria-label={`${day} ${dates.has(day) ? '실천' : '미기록'}`} className={`${dates.has(day) ? 'practiced' : ''} ${day === today ? 'current-day' : ''}`}>{DAYS[i]}</span>)}</span>}
                {goal.kind === 'amount' && <progress max={goal.target} value={Math.min(goal.target, amount)} aria-label={goal.title + ' 달성률'} />}
              </span>
            </button>
            <button className="icon-button goal-edit" aria-label={goal.title + ' 목표 설정'} title="목표 설정" onClick={() => setEditing(goal)}><Pencil size={15} /></button>
            {goal.kind === 'once' ? <button className="goal-quick" role="checkbox" aria-checked={done} aria-label={goal.title + ' 목표 달성'} onClick={() => toggle(info)}>{done && <Check size={18} />}</button>
              : <button className="goal-quick" aria-label={goal.title + ' 실천 기록'} title="실천 기록과 내역" onClick={() => setRecordId(goal.id)}><Plus size={18} /></button>}
          </div>
        })}
      </div>}
    </div>
    {editing && <GoalEditor workspace={workspace} initial={editing} today={today} onClose={() => setEditing(undefined)} onSaved={(goal, event) => { planner.chooseGoal(goal, event); setEditing(undefined) }} />}
    {progress && <PracticeDialog workspace={workspace} progress={progress} today={today} onClose={() => setRecordId('')} />}
  </section>
}
