import { useState } from 'react'
import { Link2 } from 'lucide-react'
import type { CalendarEvent, Goal, GoalLink } from '../types'
import type { Workspace } from '../hooks/useWorkspace'
import { GOAL_KINDS, linkFor, shortDate, yearOf } from '../lib/goals'
import { Dialog } from './Dialog'

export function CreditFields({ goal, link, completed, onChange }: {
  goal: Goal; link: GoalLink; completed: boolean; onChange: (link: GoalLink) => void
}) {
  return <>
    {(goal.kind === 'once' || completed) && <label className="planner-check">
      <input type="checkbox" checked={link.count} onChange={e => onChange({ ...link, count: e.target.checked })} />
      {goal.kind === 'once' ? '일정 완료 시 목표도 달성' : goal.kind === 'habit' ? '이날의 실천에 포함' : '수량 기록하기'}
    </label>}
    {goal.kind === 'amount' && completed && link.count && <label>실천 수량 ({goal.unit})
      <input type="number" required min="0.000001" step="0.000001" max="1000000000" placeholder="실제로 채운 수량" value={link.amount ?? ''} onChange={e => onChange({ ...link, amount: Number(e.target.value) || undefined })} /></label>}
  </>
}
export function EventGoalFields({ draft, goals, change }: { draft: CalendarEvent; goals: Goal[]; change: (patch: Partial<CalendarEvent>) => void }) {
  const link = draft.goalLink
  const goal = goals.find(g => g.id === link?.goalId)
  const list = goals.filter(g => g.year === yearOf(draft.date))
  if (!list.length && !link) return null
  return <div className="calendar-goal-fields">
    <label><span><Link2 size={15} /> 올해의 목표와 연결</span>
      <select value={goal?.id ?? ''} onChange={e => {
        const chosen = goals.find(g => g.id === e.target.value)
        change({ goalLink: chosen ? linkFor(chosen, draft.completedAt != null) : undefined })
      }}>
        <option value="">연결 안 함</option>
        {goal && !list.includes(goal) && <option disabled value={goal.id}>{goal.year} · {goal.title}</option>}
        {list.map(g => <option key={g.id} value={g.id}>{g.title} · {GOAL_KINDS[g.kind]}</option>)}
      </select>
    </label>
    {goal && link && <CreditFields goal={goal} link={link} completed={draft.completedAt != null} onChange={goalLink => change({ goalLink })} />}
  </div>
}
export function AmountDialog({ workspace, event, goal, onClose }: {
  workspace: Workspace; event: CalendarEvent; goal: Goal; onClose: () => void
}) {
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(value?: number) {
    if (busy) return
    setBusy(true)
    await workspace.setEventCompleted(event.id, true, value)
    onClose()
  }
  return <Dialog title={goal.title} description={`${shortDate(event.date)} · ${event.title}`} onClose={onClose} className="planner-dialog">
    <form className="planner-form" onSubmit={e => { e.preventDefault(); void save(Number(amount)) }}>
      <label>실천 수량 ({goal.unit})<input type="number" required min="0.000001" step="0.000001" max="1000000000" placeholder="실제로 채운 수량" value={amount} onChange={e => setAmount(e.target.value)} /></label>
      <div className="planner-actions"><button type="button" disabled={busy} onClick={() => void save()}>일정만 완료</button><button className="primary-button" disabled={busy}>수량 기록</button></div>
    </form>
  </Dialog>
}
