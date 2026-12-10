import { useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { ArrowDownRight, Grip, LayoutGrid } from 'lucide-react'
import { WIDGET_NAMES } from '../lib/personalization'
import { GRID_WIDTHS, placePanel } from '../lib/panelGrid'
import type { GridPanel } from '../lib/panelGrid'
import type { PanelPlacement, WidgetId, WidgetWidth } from '../types'

type Geometry = PanelPlacement & { width: WidgetWidth }
type Drag = { id: WidgetId; kind: 'move' | 'resize'; x: number; y: number; top: number; origin: Geometry; layout: GridPanel[] }
export function PanelGridCanvas({ layout, compact = false, selected, onSelect, onChange }: {
  layout: GridPanel[]; compact?: boolean; selected?: WidgetId | null; onSelect?: (id: WidgetId) => void; onChange?: (layout: GridPanel[]) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const candidate = useRef<Geometry | null>(null)
  const [ghost, setGhost] = useState<(Geometry & { id: WidgetId }) | null>(null)
  const visible = layout.filter(item => item.visible)
  const rows = Math.max(compact ? 1 : 12, ghost ? ghost.row + ghost.height + 3 : 0, ...visible.map(item => item.placement.row + item.placement.height + (compact ? 0 : 3)))
  const rowHeight = compact ? 6 : 34
  const gap = compact ? 3 : 6
  const position = (geometry: Geometry): CSSProperties => ({ gridColumn: `${geometry.column + 1} / span ${geometry.width}`, gridRow: `${geometry.row + 1} / span ${geometry.height}` })

  function begin(event: PointerEvent<HTMLButtonElement>, panel: GridPanel, kind: Drag['kind']) {
    if (!onChange || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    onSelect?.(panel.id)
    drag.current = { id: panel.id, kind, x: event.clientX, y: event.clientY, top: ref.current!.getBoundingClientRect().top, origin: { ...panel.placement, width: panel.width }, layout }
    candidate.current = null
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current
    const canvas = ref.current
    if (!active || !canvas || !onChange) return
    if (!candidate.current && Math.hypot(event.clientX - active.x, event.clientY - active.y) < 5) return
    const viewport = canvas.parentElement!
    const bounds = viewport.getBoundingClientRect()
    if (event.clientY > bounds.bottom - 30) viewport.scrollTop += 12
    else if (event.clientY < bounds.top + 30) viewport.scrollTop -= 12
    const rect = canvas.getBoundingClientRect()
    const dx = (event.clientX - active.x) / ((rect.width + gap) / 12)
    const dy = (event.clientY - active.y - (rect.top - active.top)) / (rowHeight + gap)
    const origin = active.origin
    let geometry: Geometry
    if (active.kind === 'move') geometry = { ...origin, column: Math.max(0, Math.min(12 - origin.width, origin.column + Math.round(dx / 2) * 2)), row: Math.max(0, Math.min(80, origin.row + Math.round(dy))) }
    else {
      const widths = GRID_WIDTHS.filter(width => width <= 12 - origin.column)
      const width = widths.reduce((best, value) => Math.abs(value - (origin.width + dx)) < Math.abs(best - (origin.width + dx)) ? value : best)
      geometry = { ...origin, width, height: Math.max(1, Math.min(14, origin.height + Math.round(dy))) }
    }
    candidate.current = geometry
    setGhost({ ...geometry, id: active.id })
  }
  function finish() {
    if (drag.current && candidate.current) onChange?.(placePanel(drag.current.layout, drag.current.id, drag.current.kind === 'resize' ? { ...candidate.current, heightMode: 'fixed' } : { column: candidate.current.column, row: candidate.current.row }))
    drag.current = null; candidate.current = null; setGhost(null)
  }
  function cancel() { drag.current = null; candidate.current = null; setGhost(null) }

  return <div className={`panel-grid-canvas ${compact ? 'compact-grid' : ''}`} ref={ref} role={compact ? undefined : 'group'} aria-label={compact ? undefined : '격자 배치 캔버스'} aria-hidden={compact || undefined} style={{ gridTemplateRows: `repeat(${rows}, ${rowHeight}px)`, gap }}>
    {!compact && Array.from({ length: rows * 6 }, (_, index) => <div key={`cell-${index}`} className="panel-grid-cell" aria-hidden="true" style={{ gridColumn: `${index % 6 * 2 + 1} / span 2`, gridRow: Math.floor(index / 6) + 1 }} />)}
    {visible.map(panel => <div key={panel.id} data-grid-panel={panel.id} className={`panel-grid-tile ${selected === panel.id ? 'selected' : ''} ${ghost?.id === panel.id ? 'is-dragging' : ''}`} style={position({ ...panel.placement, width: panel.width })}>
      {compact ? <span /> : <>
        <button type="button" className="panel-grid-drag" aria-label={`${WIDGET_NAMES[panel.id]} 격자 패널`} aria-pressed={selected === panel.id} onClick={() => onSelect?.(panel.id)} onPointerDown={event => begin(event, panel, 'move')} onPointerMove={move} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel} onKeyDown={event => {
          const directions: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
          const delta = directions[event.key]
          if (delta && onChange) { event.preventDefault(); onSelect?.(panel.id); onChange(placePanel(layout, panel.id, { column: panel.placement.column + delta[0], row: panel.placement.row + delta[1] })) }
        }}><span><Grip size={14} /><strong>{WIDGET_NAMES[panel.id]}</strong></span>{panel.placement.height > 1 && <><LayoutGrid size={22} strokeWidth={1.2} /><small>{panel.width / 2}칸 너비 · {panel.placement.height}칸 높이</small></>}</button>
        <button type="button" className="panel-grid-resize" aria-label={`${WIDGET_NAMES[panel.id]} 크기 조절`} title="끌어서 크기 조절 · 방향키로도 조절할 수 있어요" onPointerDown={event => begin(event, panel, 'resize')} onPointerMove={move} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel} onKeyDown={event => {
          if (!event.key.startsWith('Arrow') || !onChange) return
          event.preventDefault(); onSelect?.(panel.id)
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') onChange(placePanel(layout, panel.id, { height: panel.placement.height + (event.key === 'ArrowDown' ? 1 : -1), heightMode: 'fixed' }))
          else { const index = GRID_WIDTHS.indexOf(panel.width); const width = GRID_WIDTHS[index + (event.key === 'ArrowRight' ? 1 : -1)]; if (width) onChange(placePanel(layout, panel.id, { width })) }
        }}><ArrowDownRight size={15} /></button>
      </>}
    </div>)}
    {ghost && <div className="panel-grid-ghost" style={position(ghost)} aria-hidden="true"><span>{WIDGET_NAMES[ghost.id]}</span></div>}
  </div>
}
