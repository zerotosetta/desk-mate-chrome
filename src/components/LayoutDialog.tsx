import { useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, CalendarClock, Check, CheckSquare, Clock, Flag, LayoutGrid, Link, Monitor, Newspaper, NotebookPen, Plus, RotateCcw, Search, Smartphone, Undo2, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Dialog } from './Dialog'
import { PanelGridCanvas } from './PanelGridCanvas'
import { DEFAULT_LAYOUT, WIDGET_NAMES } from '../lib/personalization'
import { LAYOUT_PRESETS, PANEL_DESCRIPTIONS, presetLayout } from '../lib/layoutWizard'
import { addGridPanel, gridReadingOrder, panelGrid, placePanel } from '../lib/panelGrid'
import type { GridPanel } from '../lib/panelGrid'
import type { LayoutPresetId } from '../lib/layoutWizard'
import type { Workspace } from '../hooks/useWorkspace'
import type { PanelHeightMode, WidgetId, WidgetWidth } from '../types'
import './LayoutDialog.css'

const ICONS: Record<WidgetId, LucideIcon> = { search: Search, shortcuts: Link, tasks: CheckSquare, goals: Flag, timetable: Clock, news: Newspaper, dday: CalendarClock, hanja: BookOpen, notes: NotebookPen }
const STEPS = ['시작 배치', '패널 고르기', '격자에 배치']

function MobileOrder({ panels }: { panels: GridPanel[] }) {
  return <ol className="layout-mobile-order" aria-label="좁은 화면 패널 순서">{panels.map(item => <li key={item.id}>{WIDGET_NAMES[item.id]}</li>)}</ol>
}

export function LayoutDialog({ workspace, onClose, initialStep = 0 }: { workspace: Workspace; onClose: () => void; initialStep?: number }) {
  const [baseline, setBaseline] = useState(() => workspace.layout)
  const [draft, setDraft] = useState(() => panelGrid(workspace.layout))
  const [step, setStep] = useState(initialStep)
  const [preset, setPreset] = useState<LayoutPresetId | null>('current')
  const [selectedId, setSelectedId] = useState<WidgetId | null>(null)
  const [mobilePreview, setMobilePreview] = useState(false)
  const [history, setHistory] = useState<GridPanel[][]>([])
  const [applying, setApplying] = useState(false)
  const applyingRef = useRef(false)
  const [error, setError] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const visible = gridReadingOrder(draft).filter(item => item.visible)
  const selected = draft.find(item => item.id === selectedId && item.visible)
  const conflict = JSON.stringify(baseline) !== JSON.stringify(workspace.layout)

  function goToStep(next: number) { setStep(next); requestAnimationFrame(() => headingRef.current?.focus()) }
  function change(next: GridPanel[], message = '미리보기 배치를 바꿨어요.') {
    if (JSON.stringify(next) === JSON.stringify(draft)) return
    setHistory(items => [...items.slice(-19), draft]); setDraft(next); setPreset(null); setError(false); setAnnouncement(message)
  }
  function selectPreset(id: LayoutPresetId) { change(panelGrid(presetLayout(id, baseline))); setPreset(id); setSelectedId(null) }
  function toggle(id: WidgetId, added: boolean) {
    change(added ? addGridPanel(draft, id) : draft.map(item => item.id === id ? { ...item, visible: false } : item), `${WIDGET_NAMES[id]} 패널을 ${added ? '추가했어요' : '화면에서 뺐어요'}.`)
    setSelectedId(added ? id : null)
  }
  function undo() { const previous = history.at(-1); if (previous) { setDraft(previous); setHistory(items => items.slice(0, -1)); setPreset(null); setError(false); setAnnouncement('이전 배치로 되돌렸어요.') } }
  async function apply() {
    if (applyingRef.current || conflict) return
    applyingRef.current = true; setApplying(true); setError(false)
    try { if (await workspace.updateLayout(gridReadingOrder(draft))) onClose(); else setError(true) }
    catch { setError(true) }
    finally { applyingRef.current = false; setApplying(false) }
  }

  return <Dialog className="layout-wizard" title="패널 배치 마법사" description="필요한 패널을 골라, 격자 위 원하는 자리에 놓아보세요." onClose={() => { if (!applyingRef.current) onClose() }}>
    <nav className="layout-steps" aria-label="배치 마법사 단계">{STEPS.map((label, index) => <button key={label} type="button" aria-current={step === index ? 'step' : undefined} disabled={applying} onClick={() => goToStep(index)}><span>{index + 1}</span>{label}</button>)}</nav>
    <div className="layout-wizard-body">
      <fieldset className="layout-editor" disabled={applying}>
        <legend className="visually-hidden">패널 배치 편집</legend>
        <div className="layout-stage-heading"><span>STEP 0{step + 1}</span><h3 ref={headingRef} tabIndex={-1}>{step === 0 ? '어떤 하루를 만들까요?' : step === 1 ? '필요한 패널을 골라보세요' : '끌어서, 원하는 자리에'}</h3><p>{step === 0 ? '추천 배치에서 시작한 뒤 자유롭게 바꿀 수 있어요.' : step === 1 ? '패널을 빼도 메모·일정·할 일은 그대로 보관됩니다.' : '패널은 끌어서 이동하고, 오른쪽 아래 모서리로 크기를 조절하세요. 겹치는 패널은 아래로 이동해요.'}</p></div>
        {step === 0 && <div className="layout-presets">{LAYOUT_PRESETS.map(item => <button type="button" key={item.id} className={`layout-preset ${preset === item.id ? 'selected' : ''}`} aria-pressed={preset === item.id} aria-label={`${item.name} 배치 선택`} onClick={() => selectPreset(item.id)}><div className="layout-preset-preview"><PanelGridCanvas layout={panelGrid(presetLayout(item.id, baseline))} compact /></div><span className="layout-preset-name">{item.name}{preset === item.id && <Check size={15} />}</span><small>{item.description}</small></button>)}</div>}
        {step === 1 && <>
          <div className="layout-catalog-heading"><span>{visible.length}개 선택</span><button type="button" className="text-button" onClick={() => { let all = draft; for (const item of draft) if (!item.visible) all = addGridPanel(all, item.id); change(all, '모든 패널을 추가했어요.') }}>모두 추가</button></div>
          <div className="panel-catalog">{DEFAULT_LAYOUT.map(({ id }) => {
            const added = draft.some(item => item.id === id && item.visible), Icon = ICONS[id]
            return <button type="button" key={id} className={`panel-catalog-card ${added ? 'selected' : ''}`} aria-label={`${WIDGET_NAMES[id]} 패널 ${added ? '빼기' : '추가'}`} aria-pressed={added} onClick={() => toggle(id, !added)}><span className="panel-catalog-icon"><Icon size={21} strokeWidth={1.6} /></span><span className="panel-catalog-copy"><small>{PANEL_DESCRIPTIONS[id].category}</small><strong>{WIDGET_NAMES[id]}</strong><span>{PANEL_DESCRIPTIONS[id].description}</span></span><span className="panel-catalog-action">{added ? <Check size={15} /> : <Plus size={15} />}{added ? '추가됨' : '추가'}</span></button>
          })}</div>
        </>}
        {step === 2 && <>
          <div className="layout-grid-tools"><span><LayoutGrid size={14} />6칸 격자 · {visible.length}개 패널</span><button type="button" className="text-button" disabled={!history.length} onClick={undo}><Undo2 size={14} />되돌리기</button></div>
          <div className="panel-grid-viewport"><PanelGridCanvas layout={draft} selected={selectedId} onSelect={setSelectedId} onChange={change} /></div>
          {!visible.length && <p className="layout-empty">아트만 남겨두거나, 필요한 패널을 하나씩 추가해 보세요.</p>}
          <div className="layout-edit-links"><button type="button" className="text-button" onClick={() => goToStep(1)}><Plus size={15} />패널 더 고르기</button><button type="button" className="text-button" onClick={() => selectPreset('balanced')}><RotateCcw size={14} />기본 화면 구성으로 복원</button></div>
          <p className="layout-keyboard-hint">패널을 선택한 뒤 방향키로도 옮길 수 있어요. 좁은 화면에서는 위에서부터 한 줄로 정렬됩니다.</p>
        </>}
      </fieldset>
      <aside className="layout-preview-area" aria-label={step === 2 ? '선택한 패널 설정' : '배치 미리보기'}>
        {step === 2 ? <>
          <span className="eyebrow">MAKE ROOM FOR YOU</span><h3>{selected ? WIDGET_NAMES[selected.id] : '패널을 선택하세요'}</h3>
          {selected ? <fieldset className="layout-panel-settings" disabled={applying}>
            <legend className="visually-hidden">{WIDGET_NAMES[selected.id]} 배치 설정</legend>
            <p>가로 {selected.placement.column / 2 + 1}번째 칸 · 세로 {selected.placement.row + 1}번째 칸</p>
            <label>너비<select aria-label={`${WIDGET_NAMES[selected.id]} 너비`} value={selected.width} onChange={event => change(placePanel(draft, selected.id, { width: Number(event.target.value) as WidgetWidth }))}><option value={4}>2칸 · 1/3 너비</option><option value={6}>3칸 · 1/2 너비</option><option value={8}>4칸 · 2/3 너비</option><option value={12}>6칸 · 전체 너비</option></select></label>
            <label>높이 방식<select aria-label={`${WIDGET_NAMES[selected.id]} 높이 방식`} value={selected.heightMode} onChange={event => change(placePanel(draft, selected.id, { heightMode: event.target.value as PanelHeightMode }))}><option value="auto">자동 · 내용에 맞게</option><option value="fixed">고정 · 지정한 크기</option></select></label>
            <label>고정 높이<select aria-label={`${WIDGET_NAMES[selected.id]} 높이`} value={selected.placement.height} onChange={event => change(placePanel(draft, selected.id, { height: Number(event.target.value), heightMode: 'fixed' }))}>{Array.from({ length: 14 }, (_, index) => <option key={index} value={index + 1}>{index + 1}칸 높이</option>)}</select></label>
            <div className="layout-position-buttons">{([{ label: '왼쪽', icon: ArrowLeft, column: -2, row: 0 }, { label: '위', icon: ArrowUp, column: 0, row: -1 }, { label: '아래', icon: ArrowDown, column: 0, row: 1 }, { label: '오른쪽', icon: ArrowRight, column: 2, row: 0 }]).map(({ label, icon: Icon, column, row }) => <button type="button" key={label} className="icon-button" aria-label={`${WIDGET_NAMES[selected.id]} ${label}로 이동`} disabled={(column < 0 && !selected.placement.column) || (column > 0 && selected.placement.column + selected.width === 12) || (row < 0 && !selected.placement.row) || (row > 0 && selected.placement.row >= 80)} onClick={() => change(placePanel(draft, selected.id, { column: selected.placement.column + column, row: selected.placement.row + row }))}><Icon size={16} /></button>)}</div>
            <p>{selected.heightMode === 'auto' ? '자동 높이는 메인 화면의 실제 내용에 맞춰 늘어나요. 고정 높이를 고르거나 모서리를 끌면 고정으로 전환돼요.' : '내용이 많으면 패널 안에서 스크롤할 수 있어요. 메인 화면에서도 바로 조절할 수 있어요.'}</p><button type="button" className="text-button" onClick={() => toggle(selected.id, false)}><X size={14} />이 패널 빼기</button>
          </fieldset> : <p className="layout-preview-note">격자 안의 패널을 누르면 위치와 크기를 자세히 조절할 수 있어요.</p>}
          <details className="layout-mobile-details"><summary>좁은 화면 미리보기</summary><MobileOrder panels={visible} /></details>
        </> : <><span className="eyebrow">YOUR SPACE</span><h3>나의 새 탭</h3><div className="layout-preview-devices"><button type="button" aria-label="넓은 화면 미리보기" aria-pressed={!mobilePreview} onClick={() => setMobilePreview(false)}><Monitor size={15} /></button><button type="button" aria-label="좁은 화면 미리보기" aria-pressed={mobilePreview} onClick={() => setMobilePreview(true)}><Smartphone size={15} /></button></div><div className="layout-preview-hero">아트 · 시계 · 오늘의 문장</div>{mobilePreview ? <MobileOrder panels={visible} /> : <PanelGridCanvas layout={draft} compact />}<p className="layout-preview-caption">{visible.length}개의 패널 · 적용 전 미리보기</p></>}
      </aside>
    </div>
    <div className="visually-hidden" role="status">{announcement}</div>
    {conflict && !applying && <div className="layout-conflict" role="alert"><p>다른 탭에서 배치가 바뀌었어요. 어떤 배치로 이어갈까요?</p><div><button type="button" className="text-button" onClick={() => { setBaseline(workspace.layout); setDraft(panelGrid(workspace.layout)); setPreset('current'); setHistory([]); setError(false) }}>최신 배치 불러오기</button><button type="button" className="text-button" onClick={() => setBaseline(workspace.layout)}>편집 중인 배치 유지</button></div></div>}
    {error && <p className="layout-save-error" role="alert">배치를 저장하지 못했어요. 기존 화면은 유지됩니다. 다시 적용해 주세요.</p>}
    <footer className="layout-wizard-footer"><button type="button" className="text-button" disabled={applying} onClick={onClose}>취소</button><span>‘배치 적용’을 누르면 저장돼요</span><div>{step > 0 && <button type="button" className="secondary-button" disabled={applying} onClick={() => goToStep(step - 1)}><ArrowLeft size={14} />이전</button>}{step < 2 ? <button type="button" className="primary-button" onClick={() => goToStep(step + 1)}>다음: {STEPS[step + 1]}<ArrowRight size={15} /></button> : <button type="button" className="primary-button" disabled={applying || conflict} onClick={() => void apply()}>{applying ? '저장 중…' : '배치 적용'}<Check size={16} /></button>}</div></footer>
  </Dialog>
}
