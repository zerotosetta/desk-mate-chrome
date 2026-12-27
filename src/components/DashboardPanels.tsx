import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { ArrowDownRight, GripHorizontal, Plus, Undo2, X } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { PanelHeightMode, WidgetConfig, WidgetId } from '../types'
import { moveBefore, WIDGET_NAMES } from '../lib/personalization'
import { GRID_WIDTHS, gridReadingOrder, panelGrid, placePanel } from '../lib/panelGrid'
import type { GridPanel } from '../lib/panelGrid'
import { fixedPanelHeight, heightInRows, movePanelToPoint, PANEL_GAP, projectPanels } from '../lib/dashboardLayout'
import type { DisplayPanel, PanelMeasurements } from '../lib/dashboardLayout'
import { GoogleSearch } from './GoogleSearch'
import { ShortcutsPanel } from './ShortcutsPanel'
import { TodosPanel } from './TodosPanel'
import { NewsPanel } from './NewsPanel'
import { NotesPanel } from './NotesPanel'
import { HanjaPanel } from './HanjaPanel'
import { GoalsPanel } from './GoalsPanel'
import { TimetablePanel } from './TimetablePanel'
import { usePlanner } from '../hooks/usePlanner'
import { DDayPanel } from './DDayPanel'

type Drag = {
  id: WidgetId; kind: 'move' | 'resize'; x: number; y: number; boardTop: number
  origin: DisplayPanel; grid: GridPanel[]; baseline: WidgetConfig[]; measurements: PanelMeasurements; mobile: boolean
}
type Preview = { id: WidgetId; layout: WidgetConfig[]; mobile: boolean; line?: number }
type Undo = { before: WidgetConfig[]; after: string }
const signature = (layout: WidgetConfig[]) => JSON.stringify(layout.map(({ id, visible, width, placement, heightMode }) => ({ id, visible, width, placement, heightMode })))
const position = (panel: DisplayPanel, lines: number[]): CSSProperties => ({ gridColumn: `${panel.placement.column + 1} / span ${panel.width}`, gridRow: `${lines.indexOf(panel.top) + 1} / ${lines.indexOf(panel.top + panel.pixels) + 1}`, '--panel-fixed-height': `${fixedPanelHeight(panel.placement.height)}px` } as CSSProperties)

function PanelFrame({ panel, lines, disabled, busy, moving, children, onMeasure, onBegin, onMove, onFinish, onCancel, onKey, onMode }: {
  panel: DisplayPanel; lines: number[]; disabled: boolean; busy: boolean; moving: boolean; children: ReactNode
  onMeasure: (id: WidgetId, height: number) => void
  onBegin: (event: PointerEvent<HTMLButtonElement>, panel: DisplayPanel, kind: Drag['kind']) => void
  onMove: (event: PointerEvent<HTMLButtonElement>) => void; onFinish: () => void; onCancel: () => void
  onKey: (event: KeyboardEvent<HTMLButtonElement>, panel: DisplayPanel, kind: Drag['kind']) => void
  onMode: (panel: DisplayPanel, mode: PanelHeightMode) => void
}) {
  const content = useRef<HTMLDivElement>(null), toolbar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (panel.heightMode !== 'auto' || !content.current || !toolbar.current) return
    const measure = () => onMeasure(panel.id, content.current!.getBoundingClientRect().height + toolbar.current!.getBoundingClientRect().height + 10)
    let frame = 0
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure) })
    observer.observe(content.current); observer.observe(toolbar.current); measure()
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [panel.id, panel.heightMode, onMeasure])
  const name = WIDGET_NAMES[panel.id]
  const events = { onPointerMove: onMove, onPointerUp: onFinish, onPointerCancel: onCancel, onLostPointerCapture: onCancel }
  return <div className={`widget widget-${panel.id} direct-panel ${moving ? 'is-moving' : ''}`} data-widget={panel.id} data-height-mode={panel.heightMode} data-panel-row={panel.placement.row} data-panel-height={panel.placement.height} style={position(panel, lines)}>
    <div className="direct-panel-toolbar" ref={toolbar}>
      <button type="button" className="direct-panel-grip" aria-label={`${name} 패널 이동`} aria-describedby="panel-drag-help" disabled={disabled} aria-disabled={busy || undefined} title="끌어서 이동 · 방향키로 이동" onPointerDown={event => onBegin(event, panel, 'move')} onKeyDown={event => onKey(event, panel, 'move')} {...events}><GripHorizontal size={16} /><span>{name}</span></button>
      <select aria-label={`${name} 높이 방식`} title="패널 높이 방식" disabled={disabled} aria-disabled={busy || undefined} value={panel.heightMode} onChange={event => onMode(panel, event.target.value as PanelHeightMode)}><option value="auto">자동 높이</option><option value="fixed">고정 높이</option></select>
    </div>
    <div className="direct-panel-content" ref={content}>{children}</div>
    <button type="button" className="direct-panel-resize" aria-label={`${name} 패널 크기 조절`} aria-describedby="panel-drag-help" disabled={disabled} aria-disabled={busy || undefined} title="끌어서 크기 조절 · 높이를 바꾸면 고정으로 전환" onPointerDown={event => onBegin(event, panel, 'resize')} onKeyDown={event => onKey(event, panel, 'resize')} {...events}><ArrowDownRight size={16} /></button>
  </div>
}

export function DashboardPanels({ workspace, hidden, style, onManage, onAdd }: { workspace: Workspace; hidden: boolean; style: CSSProperties; onManage: () => void; onAdd: () => void }) {
  const planner = usePlanner(workspace)
  const board = useRef<HTMLDivElement>(null)
  const latest = useRef(workspace)
  useLayoutEffect(() => { latest.current = workspace }, [workspace])
  const drag = useRef<Drag | null>(null), candidate = useRef<Preview | null>(null)
  const [measurements, setMeasurements] = useState<PanelMeasurements>({})
  const [preview, setPreview] = useState<Preview | null>(null)
  const [pending, setPending] = useState(false), pendingRef = useRef(false)
  const [notice, setNotice] = useState('')
  const [failed, setFailed] = useState<{ next: WidgetConfig[]; baseline: WidgetConfig[] } | null>(null)
  const [undo, setUndo] = useState<Undo | null>(null)
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 820px)').matches)
  const grid = panelGrid(workspace.layout)
  const projected = projectPanels(grid, measurements)
  const visible = mobile ? workspace.layout.filter(item => item.visible).map(item => projected.find(panel => panel.id === item.id)!) : projected
  const canUndo = undo && undo.after === signature(workspace.layout)

  // Stable callback prevents reconnecting observers on every content edit.
  const measure = useCallback((id: WidgetId, height: number) => {
    if (height > 0) setMeasurements(previous => Math.abs((previous[id] ?? 0) - height) > 1 ? { ...previous, [id]: Math.ceil(height) } : previous)
  }, [])

  function cancel() {
    if (!drag.current) return
    drag.current = null; candidate.current = null; setPreview(null)
  }
  useEffect(() => {
    const media = window.matchMedia('(max-width: 820px)')
    const resize = () => { cancel(); setMobile(media.matches) }
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') cancel() }
    media.addEventListener('change', resize); window.addEventListener('keydown', escape); window.addEventListener('blur', cancel)
    return () => { media.removeEventListener('change', resize); window.removeEventListener('keydown', escape); window.removeEventListener('blur', cancel) }
  }, [])

  async function save(next: WidgetConfig[], baseline = latest.current.layout, restoring = false) {
    if (pendingRef.current) return
    if (signature(baseline) !== signature(latest.current.layout)) {
      setPreview(null); setFailed(null); setNotice('다른 곳에서 배치가 바뀌었어요. 최신 배치에서 다시 조절해 주세요.'); return
    }
    if (signature(next) === signature(baseline)) { setPreview(null); return }
    pendingRef.current = true; setPending(true); setFailed(null)
    try {
      if (!await latest.current.updateLayout(next)) throw new Error('layout save failed')
      setUndo(restoring ? null : { before: baseline, after: signature(next) })
      setNotice(restoring ? '이전 배치로 되돌렸어요.' : '패널 배치를 저장했어요.')
    } catch {
      setFailed({ next, baseline }); setNotice('배치를 저장하지 못했어요. 기존 배치는 유지됩니다.')
    } finally { pendingRef.current = false; setPending(false); setPreview(null) }
  }

  function begin(event: PointerEvent<HTMLButtonElement>, panel: DisplayPanel, kind: Drag['kind']) {
    if (event.button !== 0 || pendingRef.current || !workspace.ready || !board.current) return
    event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: panel.id, kind, x: event.clientX, y: event.clientY, boardTop: board.current.getBoundingClientRect().top, origin: panel, grid, baseline: workspace.layout, measurements, mobile }
    candidate.current = null
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current, canvas = board.current
    if (!active || !canvas) return
    if (!candidate.current && Math.hypot(event.clientX - active.x, event.clientY - active.y) < 5) return
    if (event.clientY > window.innerHeight - 42) window.scrollBy(0, 16)
    else if (event.clientY < 42) window.scrollBy(0, -16)
    const bounds = canvas.getBoundingClientRect()
    const dx = (event.clientX - active.x) / ((bounds.width + PANEL_GAP) / 12)
    const dy = event.clientY - active.y - (bounds.top - active.boardTop)
    let next: Preview
    if (active.mobile && active.kind === 'move') {
      const others = [...canvas.querySelectorAll<HTMLElement>('[data-widget]')].filter(item => item.dataset.widget !== active.id)
      const before = others.find(item => event.clientY < item.getBoundingClientRect().top + item.getBoundingClientRect().height / 2)
      next = { id: active.id, mobile: true, layout: moveBefore(active.baseline, active.id, before?.dataset.widget), line: (before?.getBoundingClientRect().top ?? others.at(-1)?.getBoundingClientRect().bottom ?? bounds.top) - bounds.top + (before ? -10 : 10) }
    } else if (active.kind === 'resize') {
      const widths = GRID_WIDTHS.filter(width => width <= 12 - active.origin.placement.column)
      const width = active.mobile ? active.origin.width : widths.reduce((best, value) => Math.abs(value - active.origin.width - dx) < Math.abs(best - active.origin.width - dx) ? value : best)
      next = { id: active.id, mobile: active.mobile, layout: placePanel(active.grid, active.id, { width, height: heightInRows(active.origin.pixels + dy), heightMode: 'fixed' }) }
    } else {
      const column = active.origin.placement.column + Math.round(dx / 2) * 2
      next = { id: active.id, mobile: false, layout: movePanelToPoint(active.grid, active.id, column, active.origin.top + dy, active.measurements) }
    }
    candidate.current = next; setPreview(next)
  }
  function finish() {
    const active = drag.current, next = candidate.current
    drag.current = null; candidate.current = null
    if (active && next) void save(active.mobile ? next.layout : gridReadingOrder(panelGrid(next.layout)), active.baseline)
    else setPreview(null)
  }
  function key(event: KeyboardEvent<HTMLButtonElement>, panel: DisplayPanel, kind: Drag['kind']) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) || pendingRef.current) return
    event.preventDefault()
    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1
    if (mobile && horizontal) return
    if (mobile && kind === 'move') {
      const index = visible.findIndex(item => item.id === panel.id), other = visible[index + delta]
      if (!other) return
      const next = moveBefore(workspace.layout, panel.id, delta < 0 ? other.id : visible[index + 2]?.id)
      void save(next); return
    }
    let next: GridPanel[]
    if (kind === 'move') next = placePanel(grid, panel.id, horizontal ? { column: panel.placement.column + delta * 2 } : { row: panel.placement.row + delta })
    else if (horizontal) {
      const width = GRID_WIDTHS[GRID_WIDTHS.indexOf(panel.width) + delta]
      if (!width || panel.placement.column + width > 12) return
      next = placePanel(grid, panel.id, { width })
    } else next = placePanel(grid, panel.id, { height: heightInRows(panel.pixels) + delta, heightMode: 'fixed' })
    void save(mobile ? next : gridReadingOrder(next))
  }
  function mode(panel: DisplayPanel, heightMode: PanelHeightMode) {
    const next = placePanel(grid, panel.id, { heightMode, ...(heightMode === 'fixed' ? { height: heightInRows(panel.pixels) } : {}) })
    void save(mobile ? next : gridReadingOrder(next))
  }
  const ghost = preview && projectPanels(panelGrid(preview.layout), measurements).find(item => item.id === preview.id)
  // A small set of explicit tracks avoids creating thousands of 1px grid rows for long notes.
  const lines = [...new Set([0, ...[...visible, ...(ghost ? [ghost] : [])].flatMap(panel => [panel.top, panel.top + panel.pixels])])].sort((a, b) => a - b)
  const rows = visible.length ? lines.slice(1).map((line, index) => `${line - lines[index]!}px`).join(' ') : '160px'
  return <div className="dashboard-editor" hidden={hidden} style={style}>
    <p id="panel-drag-help" className="visually-hidden">패널 위 손잡이를 끌거나 방향키로 이동하세요. 오른쪽 아래 모서리로 크기를 조절하면 높이가 고정됩니다. Esc로 끌기를 취소할 수 있어요. 자동 높이는 내용에 맞춰 늘어나요.</p>
    <div className={`dashboard widget-grid direct-panel-grid ${workspace.layout.some(item => item.placement) ? 'placed-grid' : ''} ${preview ? 'is-editing' : ''}`} ref={board} aria-busy={pending} style={{ gridTemplateRows: rows }}>
      {visible.map(panel => <PanelFrame key={panel.id} panel={panel} lines={lines} disabled={!workspace.ready} busy={pending} moving={preview?.id === panel.id} onMeasure={measure} onBegin={begin} onMove={move} onFinish={finish} onCancel={cancel} onKey={key} onMode={mode}>
        {panel.id === 'search' && <GoogleSearch hidden={false} />}
        {panel.id === 'shortcuts' && <ShortcutsPanel workspace={workspace} />}
        {panel.id === 'tasks' && <TodosPanel workspace={workspace} />}
        {panel.id === 'news' && <NewsPanel workspace={workspace} onManage={onManage} />}
        {panel.id === 'notes' && <NotesPanel workspace={workspace} autoGrow={panel.heightMode === 'auto'} />}
        {panel.id === 'hanja' && <HanjaPanel />}
        {panel.id === 'goals' && <GoalsPanel workspace={workspace} planner={planner} />}
        {panel.id === 'timetable' && <TimetablePanel workspace={workspace} planner={planner} />}
        {panel.id === 'dday' && <DDayPanel workspace={workspace} />}
      </PanelFrame>)}
      {ghost && !preview?.mobile && <div className="direct-panel-ghost" style={position(ghost, lines)} aria-hidden="true"><span>{WIDGET_NAMES[ghost.id]} · {ghost.width / 2}칸 너비{ghost.heightMode === 'auto' ? ' · 자동 높이' : ` · ${ghost.placement.height}칸 높이`}</span></div>}
      {preview?.mobile && preview.line !== undefined && <div className="direct-panel-drop-line" style={{ top: preview.line }} aria-hidden="true" />}
      {ghost && preview?.mobile && preview.line === undefined && <div className="direct-panel-size-hint" role="status">{WIDGET_NAMES[ghost.id]} · {ghost.placement.height}칸 높이</div>}
      {!visible.length && <div className="dashboard-empty"><p>필요한 패널을 더해 나만의 새 탭을 만들어보세요.</p><button className="secondary-button" disabled={!workspace.ready} onClick={onAdd}><Plus size={15} />첫 패널 추가</button></div>}
    </div>
    {(notice || pending) && <div className={`direct-panel-feedback ${failed ? 'has-error' : ''}`}>
      <span role={failed ? 'alert' : 'status'}>{pending ? '배치를 저장하고 있어요…' : notice}</span>
      {failed && <button type="button" disabled={pending} onClick={() => void save(failed.next, failed.baseline)}>배치 저장 다시 시도</button>}
      {canUndo && !failed && <button type="button" disabled={pending} onClick={() => void save(undo.before, workspace.layout, true)}><Undo2 size={13} />배치 되돌리기</button>}
      <button type="button" className="icon-button" aria-label="배치 알림 닫기" disabled={pending} onClick={() => { setNotice(''); setFailed(null) }}><X size={13} /></button>
    </div>}
  </div>
}
