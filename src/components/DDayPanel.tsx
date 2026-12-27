import { useState } from 'react'
import { CalendarDays, CalendarHeart, MessageSquare, Pencil } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import { useLocalDay } from '../hooks/useLocalDay'
import { dateKey, dateLabel } from '../lib/calendar'
import { calendarDDays, dDayColors, dDayDescription, dDayLabel, daysUntil } from '../lib/dday'
import { AmountDialog } from './GoalActions'
import { EventDialog } from './EventDialog'
import './DDayPanel.css'

export function DDayPanel({ workspace }: { workspace: Workspace }) {
  const today = dateKey(useLocalDay())
  const [opened, setOpened] = useState<{ date: string; eventId?: string } | null>(null)
  const [amountId, setAmountId] = useState('')
  const amountEvent = workspace.events.find(event => event.id === amountId)
  const amountGoal = workspace.goals.find(goal => goal.id === amountEvent?.goalLink?.goalId)
  const [saving, setSaving] = useState(false)
  const items = calendarDDays(workspace.events, today)
  const hasCompleted = workspace.events.some(event => event.showDDay === true && event.completedAt != null)
  const accent = workspace.activeTheme?.design.accentColor ?? { olive: '#53674a', clay: '#a26c53', blue: '#577786' }[workspace.settings.accent]
  const surface = workspace.activeTheme?.design.surfaceColor ?? (workspace.settings.clearPanels ? '#ffffff' : '#fdfefb')
  async function complete(id: string, checked: boolean) {
    if (saving) return
    const event = workspace.events.find(item => item.id === id)
    if (checked && workspace.goals.some(goal => goal.id === event?.goalLink?.goalId && goal.kind === 'amount')) {
      setAmountId(id)
      return
    }
    setSaving(true)
    try { await workspace.setEventCompleted(id, checked) } finally { setSaving(false) }
  }

  return <section className="dday-panel" aria-labelledby="dday-title">
    <div className="section-heading"><div><h2 id="dday-title"><CalendarHeart size={20} strokeWidth={1.6} />D-day<span className="heading-en">DAYS TO REMEMBER</span></h2><p>캘린더에서 골라 둔 소중한 날</p></div><button className="text-button dday-calendar" disabled={!workspace.ready} onClick={() => setOpened({ date: today })}><CalendarDays size={15} />캘린더 일정</button></div>
    <div className="personal-card dday-card">
      {items.length ? <ul className="dday-list panel-scroll-region" aria-label="D-day 일정 목록" tabIndex={0}>{items.map(item => {
        const days = daysUntil(item.date, today)
        const completed = item.completedAt != null
        return <li key={item.id} className={`dday-item ${days === 0 ? 'is-today' : days < 0 ? 'is-past' : ''} ${completed ? 'is-completed' : ''}`}>
          <span className="dday-badge" style={completed ? undefined : dDayColors(days, accent, surface)} aria-label={dDayDescription(days)}>{dDayLabel(days)}</span>
          <div className="dday-copy"><h3>{item.title}</h3><div className="dday-meta"><time dateTime={item.date} title={dateLabel(item.date)}>{item.date.replaceAll('-', '.')}</time><label className="dday-completion"><input type="checkbox" aria-label={`${item.title} 일정 완료`} checked={completed} disabled={saving || !workspace.ready} onChange={event => void complete(item.id, event.target.checked)} /><span>{completed ? '완료' : '진행 중'}</span></label></div>{item.comment && <p className="dday-comment" title={item.comment}><MessageSquare size={12} aria-hidden="true" /><span>{item.comment}</span></p>}</div>
          <button className="icon-button" aria-label={`${item.title} 캘린더 일정 수정`} title="캘린더 일정 수정" onClick={() => setOpened({ date: item.date, eventId: item.id })}><Pencil size={15} /></button>
        </li>
      })}</ul> : <div className="dday-empty panel-scroll-region"><CalendarHeart size={28} strokeWidth={1.3} /><p>{workspace.ready ? hasCompleted ? '진행 중인 D-day가 없어요.' : '캘린더 일정에서 D-day 표시를 체크해 주세요.' : '기억할 날을 불러오는 중이에요.'}</p><span>{hasCompleted ? '완료한 일정과 코멘트는 캘린더에 남아 있어요.' : '체크한 일정의 날짜가 이곳에 함께 표시돼요.'}</span></div>}
    </div>
    {amountEvent && amountGoal && <AmountDialog workspace={workspace} event={amountEvent} goal={amountGoal} onClose={() => setAmountId('')} />}
    {opened && <EventDialog initialDate={opened.date} initialEventId={opened.eventId} startNew={false} workspace={workspace} onClose={() => setOpened(null)} />}
  </section>
}
