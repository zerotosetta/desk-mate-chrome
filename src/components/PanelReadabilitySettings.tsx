import { useId } from 'react'
import { RotateCcw } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { PanelTextAdjustments } from '../types'
import { DEFAULT_PANEL_TEXT_ADJUSTMENTS, PANEL_TEXT_MAX, PANEL_TEXT_MIN } from '../lib/constants'

const textTypes: { key: keyof PanelTextAdjustments; label: string; description: string }[] = [
  { key: 'title', label: '제목', description: '패널·뉴스·메모 제목, 한자 훈음' },
  { key: 'body', label: '본문', description: '메모 내용·할 일·사이트 이름·한자 설명' },
  { key: 'caption', label: '보조 정보', description: '날짜·출처·버튼·안내 문구' },
]
const sizeLabel = (value: number) => `${value > 0 ? '+' : ''}${value}px`

export function PanelReadabilitySettings({ workspace }: { workspace: Workspace }) {
  const id = useId()
  const { clearPanels, panelTextAdjustments } = workspace.settings
  const preview = clearPanels ? panelTextAdjustments : { title: 0, body: 0, caption: 0 }
  return <section className="setting-section">
    <div className="setting-title"><h3>패널 가독성</h3><span>EASY TO READ</span></div>
    <label className="toggle-setting"><span>선명한 패널<small>유형별 글자 크기와 또렷한 카드 경계</small></span><input type="checkbox" checked={clearPanels} onChange={event => workspace.updateSettings({ clearPanels: event.target.checked })} /><span className="toggle-track" aria-hidden="true" /></label>
    <fieldset className="panel-text-controls" disabled={!clearPanels} aria-describedby={`${id}-hint`}>
      <legend>유형별 글자 크기</legend>
      <p className="panel-text-hint" id={`${id}-hint`}>{clearPanels ? '각 글자의 원래 크기에서 1px 단위로 조절해요. 기본값은 모두 +1px입니다.' : '선명한 패널을 켜면 저장한 글자 크기가 적용돼요.'}</p>
      {textTypes.map(({ key, label, description }) => <div className="panel-text-control" key={key}>
        <div><label htmlFor={`${id}-${key}`}>{label} 크기</label><small id={`${id}-${key}-hint`}>{description}</small></div>
        <output htmlFor={`${id}-${key}`}>{sizeLabel(panelTextAdjustments[key])}</output>
        <input id={`${id}-${key}`} type="range" min={PANEL_TEXT_MIN} max={PANEL_TEXT_MAX} step="1" value={panelTextAdjustments[key]} aria-describedby={`${id}-${key}-hint`} aria-valuetext={`원래 크기에서 ${sizeLabel(panelTextAdjustments[key])}`} onChange={event => workspace.updateSettings({ panelTextAdjustments: { ...panelTextAdjustments, [key]: Number(event.target.value) } })} />
      </div>)}
      <button type="button" className="text-button panel-text-reset" onClick={() => workspace.updateSettings({ panelTextAdjustments: { ...DEFAULT_PANEL_TEXT_ADJUSTMENTS } })}><RotateCcw size={13} />글자 크기 기본값 복원</button>
    </fieldset>
    <div className="panel-text-preview" role="group" aria-label="글자 크기 미리보기">
      <strong style={{ fontSize: 18 + preview.title }}>오늘의 작은 발견</strong>
      <p style={{ fontSize: 13 + preview.body }}>읽고 싶은 소식과 떠오른 생각을 담아보세요.</p>
      <small style={{ fontSize: 10 + preview.caption }}>오늘의 소식 · 방금 전</small>
    </div>
  </section>
}
