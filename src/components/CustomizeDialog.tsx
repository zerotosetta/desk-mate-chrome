import { useRef, useState } from 'react'
import { ArrowUpRight, Check, ImagePlus, LoaderCircle, Sparkles, Star, Upload } from 'lucide-react'
import { Dialog } from './Dialog'
import { ARTWORKS } from '../lib/constants'
import { prepareImage } from '../lib/image'
import type { Workspace } from '../hooks/useWorkspace'
import type { Accent, ArtId, Settings } from '../types'

const accents: { id: Accent; name: string }[] = [{ id: 'olive', name: '올리브' }, { id: 'clay', name: '테라코타' }, { id: 'blue', name: '블루' }]

export function CustomizeDialog({ workspace, onClose, onThemes }: { workspace: Workspace; onClose: () => void; onThemes: () => void }) {
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { settings } = workspace
  function toggleFavorite(id: ArtId) { workspace.updateSettings({ favoriteArts: settings.favoriteArts.includes(id) ? settings.favoriteArts.filter(art => art !== id) : [...settings.favoriteArts, id] }) }
  async function upload(file?: File) {
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const image = await prepareImage(file)
      workspace.setCustomImage(image)
      workspace.updateSettings({ art: 'custom', artRotation: 'off' })
    } catch (cause) { setError(cause instanceof Error ? cause.message : '이미지를 불러오지 못했어요.') }
    finally { setUploading(false); if (input.current) input.current.value = '' }
  }
  return <Dialog title="나만의 분위기" description="새 탭이 조금 더 나다워지는 시간." onClose={onClose} drawer>
    <div className="theme-entry"><Sparkles size={21} /><div><strong>{workspace.activeTheme?.name ?? '배경부터 글꼴까지, 테마 세트'}</strong><p>{workspace.activeTheme ? '테마의 메인 아트를 사용 중이에요.' : '편안한 자연, 판타지와 위비의 푸른 세계.'}</p><button className="text-button" onClick={onThemes}>테마 세트 관리<ArrowUpRight size={14} /></button>{workspace.activeTheme && <button className="text-button" onClick={() => void workspace.applyTheme(null)}>기본 꾸미기로 돌아가기</button>}</div></div>
    {!workspace.activeTheme && <>
    <section className="setting-section"><div className="setting-title"><h3>마음에 드는 풍경</h3><span>ART COLLECTION</span></div><div className="art-options">{ARTWORKS.map(art => <div className="art-choice" key={art.id}><button className={`art-option ${settings.art === art.id && settings.artRotation === 'off' ? 'selected' : ''}`} aria-pressed={settings.art === art.id && settings.artRotation === 'off'} onClick={() => workspace.updateSettings({ art: art.id, artRotation: 'off' })}><img src={art.file} alt="" /><span className="art-option-caption"><span>{art.name}</span>{settings.art === art.id && settings.artRotation === 'off' ? <Check size={14} /> : <span>{art.number}</span>}</span></button><button className={`art-favorite ${settings.favoriteArts.includes(art.id) ? 'active' : ''}`} aria-label={`아트 ${art.number} 즐겨찾기`} aria-pressed={settings.favoriteArts.includes(art.id)} title={`${art.name} 즐겨찾기`} onClick={() => toggleFavorite(art.id)}><Star size={13} fill={settings.favoriteArts.includes(art.id) ? 'currentColor' : 'none'} /></button></div>)}</div>
      {workspace.customImage && <><button className={`custom-preview ${settings.art === 'custom' && settings.artRotation === 'off' ? 'selected' : ''}`} aria-pressed={settings.art === 'custom' && settings.artRotation === 'off'} onClick={() => workspace.updateSettings({ art: 'custom', artRotation: 'off' })}><img src={workspace.customImage} alt="업로드한 아트 미리보기" /><span>내가 담은 풍경</span>{settings.art === 'custom' && settings.artRotation === 'off' && <Check size={16} />}</button><label className="inline-checkbox custom-favorite"><input type="checkbox" checked={settings.favoriteArts.includes('custom')} onChange={() => toggleFavorite('custom')} />내 이미지도 즐겨찾기에 포함</label></>}
      <button className="upload-button" disabled={uploading} onClick={() => input.current?.click()}>{uploading ? <LoaderCircle size={19} className="spin" /> : <ImagePlus size={19} />}<span>{uploading ? '이미지를 준비하고 있어요' : '내 이미지 업로드'}<small>JPG, PNG, WebP · 최대 10MB</small></span><Upload size={16} /></button><input className="visually-hidden" ref={input} aria-label="아트 이미지 파일" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void upload(event.target.files?.[0])} tabIndex={-1} />
      {error && <p className="inline-error" role="alert">{error}</p>}
      {workspace.customImage && <label className="range-setting">이미지 어둡게<span>{settings.imageShade}%</span><input type="range" min="0" max="70" value={settings.imageShade} onChange={event => workspace.updateSettings({ imageShade: Number(event.target.value) })} /></label>}
      <div className="art-rotation"><label>배경 전환<select value={settings.artRotation} onChange={event => workspace.updateSettings({ artRotation: event.target.value as Settings['artRotation'] })}><option value="off">선택한 배경 유지</option><option value="tab">새 탭마다 변경</option><option value="daily">하루마다 변경</option></select></label><p>별표를 켠 풍경들을 차례로 보여줘요. 매일 전환은 이 기기의 날짜를 기준으로 합니다.</p>{settings.favoriteArts.filter(id => id !== 'custom' || workspace.customImage).length === 0 && <p className="inline-error">즐겨찾은 풍경이 없어 선택한 배경을 유지합니다.</p>}</div>
    </section>
    <section className="setting-section"><div className="setting-title"><h3>나의 포인트 컬러</h3><span>COLOR PALETTE</span></div><div className="accent-options">{accents.map(accent => <button key={accent.id} className={settings.accent === accent.id ? 'selected' : ''} aria-pressed={settings.accent === accent.id} onClick={() => workspace.updateSettings({ accent: accent.id })}><span className={`accent-swatch accent-${accent.id}`}>{settings.accent === accent.id && <Check size={15} />}</span>{accent.name}</button>)}</div></section>
    </>}
    <section className="setting-section"><div className="setting-title"><h3>작은 디테일</h3><span>JUST FOR YOU</span></div><label className="name-setting">어떻게 불러드릴까요?<input placeholder="이름 또는 닉네임" maxLength={20} value={settings.name} onChange={event => workspace.updateSettings({ name: event.target.value })} /></label><label className="toggle-setting"><span>시계 표시<small>풍경 위에 현재 시간을 보여줘요</small></span><input type="checkbox" checked={settings.showClock} onChange={event => workspace.updateSettings({ showClock: event.target.checked })} /><span className="toggle-track" aria-hidden="true" /></label></section>
    <section className="setting-section"><div className="setting-title"><h3>패널 가독성</h3><span>EASY TO READ</span></div><label className="toggle-setting"><span>선명한 패널<small>크기와 배치는 그대로, 글자와 카드 경계를 또렷하게</small></span><input type="checkbox" checked={settings.clearPanels} onChange={event => workspace.updateSettings({ clearPanels: event.target.checked })} /><span className="toggle-track" aria-hidden="true" /></label></section>
    <footer className="dialog-footer"><span>{workspace.saveError ? '저장 실패 · 상단에서 다시 시도해 주세요' : workspace.saving ? '저장 중…' : '변경한 설정은 자동으로 저장돼요'}</span><button className="primary-button" onClick={onClose}>완료<Check size={16} /></button></footer>
  </Dialog>
}
