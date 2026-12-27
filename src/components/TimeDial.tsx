import { createElement, useRef } from 'react'
import type { PointerEvent } from 'react'
import { CircleCheck, Flag } from 'lucide-react'
import { plannerIcon, eventTone } from '../lib/plannerIcons'
import type { CalendarEvent, Goal } from '../types'
import { eventTime } from '../lib/calendar'
import { clockTime, minuteAt, point, sector, timeSegments } from '../lib/timetable'

interface DialProps {
  events: CalendarEvent[]
  selected?: CalendarEvent
  now?: number
  goal?: Goal
  onSelect?: (event: CalendarEvent) => void
  onAdd?: (minute: number) => void
  onAdjust?: (side: 'start' | 'end', time: string) => void
}
export function TimeDial({ events, selected, now, goal, onSelect, onAdd, onAdjust }: DialProps) {
  const ref = useRef<SVGSVGElement>(null)
  const segments = timeSegments(events)
  const active = segments.find(item => item.event.id === selected?.id)
  const live = now !== undefined && active && now >= active.start && now < active.end
  const showClock = now !== undefined && (!selected || live)
  const centralIcon = selected && plannerIcon(goal?.title ?? selected.title)
  const CentralIcon = centralIcon ?? Flag
  function readMinute(event: PointerEvent<SVGElement> | React.MouseEvent<SVGElement>) {
    const rect = ref.current!.getBoundingClientRect()
    return minuteAt(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2)
  }
  return <div className="time-dial">
    <svg ref={ref} viewBox="0 0 320 320" aria-label="24시간 원형 시간표">
      <circle cx="160" cy="160" r="100" strokeWidth="54" stroke="currentColor" opacity=".065" fill="none"
        className={onAdd ? 'open-slot' : ''} onClick={e => onAdd?.(readMinute(e))} />
      {Array.from({ length: 24 }, (_, h) => {
        const major = h % 6 === 0
        const [x1, y1] = point(h * 60, 131), [x2, y2] = point(h * 60, major ? 138 : 135)
        const [x, y] = point(h * 60, 150)
        return <g key={h}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={major ? 1 : .55} strokeWidth={major ? 1.6 : .8} />
          {major && <text x={x} y={y} fill="currentColor" textAnchor="middle" dominantBaseline="central">{String(h).padStart(2, '0')}</text>}</g>
      })}
      {segments.map(({ event, start, end, lane, lanes }) => {
        const inner = 73 + lane * 54 / lanes, outer = inner + 54 / lanes
        const chosen = event.id === selected?.id
        const size = Math.min(20, 40 / lanes, (end - start) * .29)
        const [x, y] = point((start + end) / 2, (inner + outer) / 2)
        const Icon = event.completedAt != null ? CircleCheck : plannerIcon(event.title)
        return <g key={event.id}>
          <path className={onSelect ? 'time-arc' : ''} d={sector(start, end, inner, outer)} fill={chosen ? 'var(--accent)' : eventTone(event)}
            stroke="var(--surface, #fdfefb)" strokeWidth={Math.min(1.45, (end - start) * .08)}
            role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined} aria-label={`${event.title} ${eventTime(event)} 시간대`}
            aria-pressed={onSelect && chosen} onClick={() => onSelect?.(event)}
            onKeyDown={e => { if (onSelect && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(event) } }}>
            <title>{event.title} · {eventTime(event)}</title></path>
          {size >= 11 && <Icon x={x - size / 2} y={y - size / 2} size={size} color={chosen ? 'var(--planner-contrast)' : '#374233'} pointerEvents="none" strokeWidth={1.6} />}
        </g>
      })}
      {now !== undefined && !onAdjust && <circle cx={point(now, 130)[0]} cy={point(now, 130)[1]} r="3.8" fill="var(--ink)" stroke="var(--surface, white)" strokeWidth="1.3" pointerEvents="none" />}
      {active && onAdjust && (['start', 'end'] as const).map(side => {
        const [cx, cy] = point(active[side], 127)
        return <g key={side}><circle cx={cx} cy={cy} r="5" fill="var(--surface, white)" stroke="var(--accent)" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="11" className="dial-handle" fill="transparent"
            onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={e => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
              const time = readMinute(e)
              const value = side === 'start' ? Math.min(active.end - 15, time) : Math.max(active.start + 15, time || 1439)
              onAdjust(side, clockTime(Math.max(0, Math.min(1439, value))))
            }} /></g>
      })}
    </svg>
    <div className="dial-center">
      {showClock ? <strong>{clockTime(now)}</strong> : selected ? createElement(CentralIcon, { size: 23, strokeWidth: 1.5 }) : <strong>24h</strong>}
      <span>{selected ? selected.title + (live && selected.completedAt == null ? ' 중' : '') : '빈 시간'}</span>
      {!showClock && selected && <small>{eventTime(selected)}</small>}
    </div>
  </div>
}
