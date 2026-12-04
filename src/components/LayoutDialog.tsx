import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, GripVertical, RotateCcw } from 'lucide-react'
import { Dialog } from './Dialog'
import { DEFAULT_LAYOUT, moveBefore, WIDGET_NAMES } from '../lib/personalization'
import type { Workspace } from '../hooks/useWorkspace'
import type { WidgetWidth } from '../types'

export function LayoutDialog({ workspace, onClose }: { workspace: Workspace; onClose: () => void }) {
  const [dragging, setDragging] = useState<string | null>(null)
  return <Dialog title="화면 구성" description="필요한 위젯을 고르고, 순서와 너비를 바꿔보세요. 변경은 바로 저장됩니다." onClose={onClose} drawer>
    <p className="layout-tip">끌어서 순서를 바꾸거나 화살표를 사용하세요. 좁은 화면에서는 위에서부터 한 줄로 표시됩니다.</p>
    <div className="layout-options">{workspace.layout.map((widget, index) => <div key={widget.id} className={`layout-option ${dragging === widget.id ? 'dragging' : ''}`} data-widget={widget.id} draggable onDragStart={event => { event.dataTransfer.setData('application/x-teum-widget', widget.id); event.dataTransfer.effectAllowed = 'move'; setDragging(widget.id) }} onDragEnd={() => setDragging(null)} onDragOver={event => { if (dragging) event.preventDefault() }} onDrop={event => { event.preventDefault(); workspace.updateLayout(moveBefore(workspace.layout, event.dataTransfer.getData('application/x-teum-widget'), widget.id)); setDragging(null) }}>
      <GripVertical size={17} className="drag-grip" /><label><input type="checkbox" checked={widget.visible} onChange={event => workspace.updateLayout(workspace.layout.map(item => item.id === widget.id ? { ...item, visible: event.target.checked } : item))} />{WIDGET_NAMES[widget.id]} 표시</label>
      <select aria-label={`${WIDGET_NAMES[widget.id]} 너비`} value={widget.width} onChange={event => workspace.updateLayout(workspace.layout.map(item => item.id === widget.id ? { ...item, width: Number(event.target.value) as WidgetWidth } : item))}><option value={4}>1/3 너비</option><option value={6}>1/2 너비</option><option value={8}>2/3 너비</option><option value={12}>전체 너비</option></select>
      <div><button className="icon-button" aria-label={`${WIDGET_NAMES[widget.id]} 위로 이동`} disabled={index === 0} onClick={() => workspace.updateLayout(moveBefore(workspace.layout, widget.id, workspace.layout[index - 1]?.id))}><ArrowUp size={15} /></button><button className="icon-button" aria-label={`${WIDGET_NAMES[widget.id]} 아래로 이동`} disabled={index === workspace.layout.length - 1} onClick={() => workspace.updateLayout(moveBefore(workspace.layout, widget.id, workspace.layout[index + 2]?.id))}><ArrowDown size={15} /></button></div>
    </div>)}</div>
    <button className="text-button layout-reset" onClick={() => workspace.updateLayout(DEFAULT_LAYOUT.map(widget => ({ ...widget })))}><RotateCcw size={14} />기본 화면 구성으로 복원</button>
    <footer className="dialog-footer"><span>{workspace.saveError ? '저장 실패 · 상단에서 다시 시도해 주세요' : workspace.saving ? '저장 중…' : '화면 구성을 저장했어요'}</span><button className="primary-button" onClick={onClose}>완료<Check size={16} /></button></footer>
  </Dialog>
}
