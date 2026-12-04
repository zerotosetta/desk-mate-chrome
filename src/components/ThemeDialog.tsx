import { useRef, useState } from 'react'
import { Check, Copy, ImagePlus, LoaderCircle, Palette, Pencil, Plus, RotateCcw, Save, Sparkles, Trash2, Undo2, X } from 'lucide-react'
import { Dialog } from './Dialog'
import type { Workspace } from '../hooks/useWorkspace'
import type { ThemeAsset, ThemeDesign, ThemeFont, ThemePattern, ThemeSet } from '../types'
import { BASE_DESIGN, contrastRatio, makeThemeAsset, THEME_ART, THEME_FONTS, THEME_PATTERNS, THEME_PRESETS, themeBackdropStyle, themeImage, themeStyle } from '../lib/themes'
import { prepareThemeImage } from '../lib/image'
import { CalendarGlassFilter } from './CalendarGlassFilter'

function ThemePreview({ design, assets }: { design: ThemeDesign; assets: Record<string, ThemeAsset> }) {
  return <div className="theme-preview" style={themeStyle(design)} aria-label="테마 미리보기">
    <CalendarGlassFilter id="calendar-glass-preview" blur={design.calendarBlur} refraction={14} />
    <div className="theme-preview-pattern" style={themeBackdropStyle(design, assets)} />
    <div className="theme-preview-top"><span>teum.</span><span>나만의 작은 세계</span></div>
    <div className="theme-preview-hero" style={{ backgroundImage: `linear-gradient(90deg, #000000${Math.round(design.heroShade / 100 * 255).toString(16).padStart(2, '0')}, transparent), url("${themeImage(design.mainImage, assets) || 'art/grove.svg'}")` }}><strong>08:24</strong><span>나의 속도로 머무는 시간.</span><div className="theme-preview-calendar" role="img" aria-label="달력 글자색 미리보기"><div>{['일', '월', '화', '수', '목', '금', '토'].map((day, index) => <span key={day} className={index === 0 ? 'calendar-sunday' : index === 6 ? 'calendar-saturday' : undefined}>{day}</span>)}</div><div>{Array.from({ length: 28 }, (_, index) => <span key={index} className={index % 7 === 0 ? 'calendar-sunday' : index % 7 === 6 ? 'calendar-saturday' : undefined}>{index + 1}</span>)}</div></div></div>
    <div className="theme-preview-grid"><div><strong>오늘의 이야기</strong><p>빛과 색, 그리고 새로운 생각</p><i /><i /></div><div><strong>작은 메모</strong><p>나만의 모험을 기록해요.</p><button type="button" tabIndex={-1} aria-hidden="true">새로운 시작</button></div></div>
    <span className="theme-preview-caption">실제 화면의 배치와 콘텐츠는 유지됩니다.</span>
  </div>
}

export function ThemeDialog({ workspace, onClose }: { workspace: Workspace; onClose: () => void }) {
  const [draft, setDraft] = useState<ThemeSet | null>(null)
  const [uploads, setUploads] = useState<Record<string, ThemeAsset>>({})
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<'mainImage' | 'backgroundImage' | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [deleted, setDeleted] = useState<{ theme: ThemeSet; wasActive: boolean } | null>(null)
  const editor = useRef<HTMLDivElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const assetVersion = useRef(0)
  const assets = { ...workspace.themeAssets, ...uploads }
  const working = busy || uploading !== null
  const update = (patch: Partial<ThemeDesign>) => { setDraft(value => value ? { ...value, design: { ...value.design, ...patch } } : null); setError('') }
  function start(theme?: ThemeSet, edit = false) {
    ++assetVersion.current; setUploads({}); setError(''); setNotice('')
    let name = theme ? edit ? theme.name : `${theme.name} 복사` : '나의 판타지'
    if (!edit) { let suffix = 2; const base = name; while (workspace.themes.some(item => item.name === name)) name = `${base} ${suffix++}` }
    setDraft({ id: edit && theme ? theme.id : `user:${crypto.randomUUID()}`, name, description: theme?.description ?? '', design: { ...(theme?.design ?? workspace.activeTheme?.design ?? BASE_DESIGN) }, updatedAt: Date.now() })
    window.setTimeout(() => { editor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); nameInput.current?.focus({ preventScroll: true }) }, 0)
  }
  async function upload(file: File | undefined, target: 'mainImage' | 'backgroundImage') {
    if (!file) return
    const version = ++assetVersion.current
    setUploading(target); setError('')
    try {
      const image = await prepareThemeImage(file)
      const asset = await makeThemeAsset(image, file.name)
      if (version !== assetVersion.current) return
      setUploads(values => ({ ...values, [asset.id]: asset }))
      update({ [target]: asset.id, ...(target === 'backgroundImage' ? { backgroundMode: 'image' as const, backgroundOpacity: 30 } : {}) })
    } catch (cause) { if (version === assetVersion.current) setError(cause instanceof Error ? cause.message : '이미지를 불러오지 못했어요.') }
    finally { if (version === assetVersion.current) setUploading(null) }
  }
  async function save(updatedAt: number) {
    if (!draft || working || !draft.name.trim()) return
    const name = draft.name.trim()
    if (workspace.themes.some(theme => theme.id !== draft.id && theme.name.toLocaleLowerCase() === name.toLocaleLowerCase())) { setError('이미 있는 세트 이름이에요. 다른 이름을 입력해 주세요.'); return }
    if (draft.design.backgroundMode === 'image' && !themeImage(draft.design.backgroundImage, assets)) { setError('페이지 배경으로 사용할 이미지를 선택해 주세요.'); return }
    setBusy(true); setError('')
    try {
      const needed = Object.values(uploads).filter(asset => asset.id === draft.design.mainImage || asset.id === draft.design.backgroundImage)
      if (!await workspace.saveTheme({ ...draft, name, updatedAt }, needed)) { setError('테마를 저장하지 못했어요. 저장 공간을 확인하고 다시 저장해 주세요.'); return }
      if (!await workspace.applyTheme(draft.id)) { setError('테마는 저장했지만 적용 설정을 저장하지 못했어요. 다시 시도해 주세요.'); return }
      setNotice(`${name} 세트를 저장하고 적용했어요.`); setDraft(null); setUploads({})
    } finally { setBusy(false) }
  }
  async function apply(theme: ThemeSet) {
    setBusy(true); setError('')
    try { if (await workspace.applyTheme(theme.id)) setNotice(`${theme.name} 세트를 적용했어요.`); else setError('적용 설정을 저장하지 못했어요. 다시 시도해 주세요.') }
    finally { setBusy(false) }
  }
  function card(theme: ThemeSet, preset: boolean) {
    const active = workspace.activeTheme?.id === theme.id
    const style = themeStyle(theme.design)
    return <article className={`theme-card ${active ? 'selected' : ''}`} key={theme.id} data-theme={theme.id} style={style}>
      <button className="theme-card-apply" aria-label={`${theme.name} 적용`} aria-pressed={active} disabled={working || !workspace.ready} onClick={() => void apply(theme)}>
        <div className="theme-card-art" style={{ backgroundColor: theme.design.backgroundColor }}><img src={themeImage(theme.design.mainImage, assets) || 'art/grove.svg'} alt="" />{active && <span><Check size={12} />적용 중</span>}</div>
        <div className="theme-card-copy"><strong>{theme.name}</strong><p>{theme.description || '내가 고른 색과 이미지로 만든 테마'}</p><div className="theme-card-details"><span className="theme-swatches">{[theme.design.backgroundColor, theme.design.surfaceColor, theme.design.textColor, theme.design.accentColor].map((color, index) => <i style={{ background: color }} key={index} />)}</span><small>{THEME_FONTS.find(font => font.id === theme.design.bodyFont)?.name.split(' · ')[0]}</small></div></div>
      </button>
      <div className="theme-card-actions"><button disabled={working} onClick={() => start(theme)} aria-label={`${theme.name} 복제`}><Copy size={13} />{preset ? '내 세트로 복제' : '복제'}</button>{!preset && <><button disabled={working} onClick={() => start(theme, true)} aria-label={`${theme.name} 수정`}><Pencil size={13} />수정</button><button disabled={working} aria-label={`${theme.name} 삭제`} onClick={async () => {
        const wasActive = active
        setBusy(true); setError('')
        try { if (await workspace.deleteTheme(theme.id)) { setDeleted({ theme, wasActive }); setNotice(`${theme.name} 세트를 삭제했어요.${wasActive ? ' 기본 꾸미기로 돌아갑니다.' : ''}`) } else setError('삭제를 저장하지 못했어요. 상단에서 다시 시도해 주세요.') }
        finally { setBusy(false) }
      }}><Trash2 size={13} />삭제</button></>}</div>
    </article>
  }
  return <Dialog title="테마 세트" description="배경부터 아트, 색과 글꼴까지. 나만의 세계를 한 번에 입혀보세요." className="theme-manager" onClose={() => { if (!busy) { ++assetVersion.current; onClose() } }}>
    <div className="theme-manager-toolbar"><div><Sparkles size={16} /><span>현재 테마<strong>{workspace.activeTheme?.name ?? '기본 꾸미기'}</strong></span></div><div><button className="text-button" disabled={working || !workspace.activeTheme} onClick={async () => { if (await workspace.applyTheme(null)) setNotice('기본 꾸미기로 돌아왔어요.') }}><RotateCcw size={14} />기본 꾸미기</button><button className="primary-button" disabled={working} onClick={() => start()}><Plus size={14} />새 세트 만들기</button></div></div>
    {notice && <p className="theme-notice" role="status">{notice}</p>}
    {error && !draft && <p className="inline-error" role="alert">{error}</p>}
    {deleted && <div className="theme-undo"><span>{deleted.theme.name}</span><button className="text-button" disabled={working} onClick={async () => {
      setBusy(true)
      try { if (await workspace.saveTheme(deleted.theme, [])) { if (deleted.wasActive) await workspace.applyTheme(deleted.theme.id); setDeleted(null); setNotice('삭제한 세트를 복원했어요.') } }
      finally { setBusy(false) }
    }}><Undo2 size={13} />테마 삭제 취소</button></div>}
    <section className="theme-collection"><div className="theme-section-title"><h3>추천 테마 컬렉션</h3><span>{THEME_PRESETS.length} LITTLE WORLDS</span></div><div className="theme-card-grid">{THEME_PRESETS.map(theme => card(theme, true))}</div></section>
    <section className="theme-collection"><div className="theme-section-title"><h3>내 테마 세트 <span>{workspace.themes.length}</span></h3><span>MY COLLECTION</span></div>{workspace.themes.length > 0 ? <div className="theme-card-grid">{workspace.themes.map(theme => card(theme, false))}</div> : <div className="theme-empty"><Palette size={22} /><p>기본 세트를 복제하거나, 좋아하는 조합을 새로 저장해 보세요.</p></div>}</section>
    {draft && <div ref={editor} className="theme-editor">
      <div className="theme-section-title"><h3>{workspace.themes.some(theme => theme.id === draft.id) ? '세트 수정' : '새로운 세트'}</h3><button className="icon-button" aria-label="테마 편집 취소" disabled={working} onClick={() => { ++assetVersion.current; setDraft(null); setUploads({}); setError('') }}><X size={18} /></button></div>
      <div className="theme-editor-grid"><form className="theme-fields" onSubmit={event => { event.preventDefault(); void save(Date.now()) }}>
        <label>세트 이름<input ref={nameInput} value={draft.name} maxLength={40} required onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>짧은 설명<input value={draft.description} maxLength={120} onChange={event => setDraft({ ...draft, description: event.target.value })} placeholder="이 테마를 기억할 한 문장" /></label>
        <fieldset><legend>페이지 배경</legend><label>배경 종류<select value={draft.design.backgroundMode} onChange={event => update({ backgroundMode: event.target.value as ThemeDesign['backgroundMode'] })}><option value="color">단색</option><option value="pattern">패턴</option><option value="image">이미지 / 아트</option></select></label>
          {draft.design.backgroundMode === 'pattern' && <label>배경 패턴<select value={draft.design.backgroundPattern} onChange={event => update({ backgroundPattern: event.target.value as ThemePattern })}>{THEME_PATTERNS.map(pattern => <option value={pattern.id} key={pattern.id}>{pattern.name}</option>)}</select></label>}
          {draft.design.backgroundMode === 'image' && <><label>배경 이미지<select value={draft.design.backgroundImage ?? ''} onChange={event => update({ backgroundImage: event.target.value || null })}><option value="">이미지 선택</option>{THEME_ART.map(art => <option key={art.value} value={art.value}>{art.name}</option>)}{Object.values(assets).map(asset => <option value={asset.id} key={asset.id}>업로드 · {asset.name}</option>)}</select></label><label className="theme-upload"><ImagePlus size={15} />배경 이미지 업로드<input aria-label="테마 배경 이미지 파일" type="file" accept="image/jpeg,image/png,image/webp" disabled={working} onChange={event => { void upload(event.target.files?.[0], 'backgroundImage'); event.target.value = '' }} /></label></>}
          {draft.design.backgroundMode !== 'color' && <label>배경 농도 <span>{draft.design.backgroundOpacity}%</span><input type="range" aria-label="배경 농도" min={0} max={100} value={draft.design.backgroundOpacity} onChange={event => update({ backgroundOpacity: Number(event.target.value) })} /></label>}
        </fieldset>
        <fieldset><legend>메인 아트</legend><label>메인 이미지<select value={draft.design.mainImage} onChange={event => update({ mainImage: event.target.value })}>{THEME_ART.map(art => <option key={art.value} value={art.value}>{art.name}</option>)}{Object.values(assets).map(asset => <option value={asset.id} key={asset.id}>업로드 · {asset.name}</option>)}</select></label><label className="theme-upload"><ImagePlus size={15} />메인 이미지 업로드<input aria-label="테마 메인 이미지 파일" type="file" accept="image/jpeg,image/png,image/webp" disabled={working} onChange={event => { void upload(event.target.files?.[0], 'mainImage'); event.target.value = '' }} /></label><label>메인 이미지 어둡기 <span>{draft.design.heroShade}%</span><input aria-label="메인 이미지 어둡기" type="range" min={0} max={85} value={draft.design.heroShade} onChange={event => update({ heroShade: Number(event.target.value) })} /></label></fieldset>
        <fieldset className="calendar-glass-controls"><legend>달력 유리</legend>
          <div className="theme-glass-presets" role="group" aria-label="달력 유리 빠른 설정">
            <button type="button" disabled={working} aria-pressed={draft.design.calendarTransparency === 96 && draft.design.calendarBlur === 0} onClick={() => update({ calendarTransparency: 96, calendarBlur: 0 })}>맑은 유리<small>투명도 96% · 블러 0</small></button>
            <button type="button" disabled={working} aria-pressed={draft.design.calendarTransparency === 86 && draft.design.calendarBlur === 12} onClick={() => update({ calendarTransparency: 86, calendarBlur: 12 })}>부드러운 유리<small>투명도 86% · 블러 12</small></button>
          </div>
          <label>달력 배경 투명도 <span>{draft.design.calendarTransparency}%</span><input type="range" aria-label="달력 배경 투명도" aria-valuetext={`${draft.design.calendarTransparency}% 투명`} min={0} max={100} step={1} value={draft.design.calendarTransparency} disabled={working} onChange={event => update({ calendarTransparency: Number(event.target.value) })} /></label>
          <p className="theme-field-hint">0%는 불투명, 100%는 배경색 없이 아트가 그대로 비쳐요.</p>
          <label>달력 블러 강도 <span>{draft.design.calendarBlur}px</span><input type="range" aria-label="달력 블러 강도" aria-valuetext={draft.design.calendarBlur === 0 ? '0px · 맑은 유리' : `${draft.design.calendarBlur}px`} min={0} max={30} step={1} value={draft.design.calendarBlur} disabled={working} onChange={event => update({ calendarBlur: Number(event.target.value) })} /></label>
          <p className="theme-field-hint">블러를 0으로 낮추면 아트가 선명하게 비치고, 가장자리 굴절과 반사광만 남아요.</p>
        </fieldset>
        <fieldset><legend>색상</legend><div className="theme-colors">{([{ key: 'backgroundColor', name: '페이지 배경색' }, { key: 'surfaceColor', name: '카드 배경색' }, { key: 'textColor', name: '본문 글자색' }, { key: 'accentColor', name: '포인트 색상' }, { key: 'heroTextColor', name: '메인 글자색' }, { key: 'calendarTextColor', name: '달력 글자색' }, { key: 'calendarSaturdayColor', name: '토요일 글자색' }, { key: 'calendarSundayColor', name: '일요일 글자색' }] as const).map(color => <label key={color.key}><input type="color" aria-label={color.name} value={draft.design[color.key]} onChange={event => update({ [color.key]: event.target.value })} /><span>{color.name}<small>{draft.design[color.key].toUpperCase()}</small></span></label>)}</div>{(contrastRatio(draft.design.textColor, draft.design.surfaceColor) < 4.5 || contrastRatio(draft.design.textColor, draft.design.backgroundColor) < 4.5) && <p className="theme-contrast" role="status">글자가 배경과 비슷해 읽기 어려울 수 있어요. 글자색이나 배경색을 조절해 보세요.</p>}</fieldset>
        <fieldset><legend>글꼴</legend><label>본문 폰트<select value={draft.design.bodyFont} onChange={event => update({ bodyFont: event.target.value as ThemeFont })}>{THEME_FONTS.map(font => <option value={font.id} key={font.id}>{font.name}</option>)}</select></label><label>제목과 시계 폰트<select value={draft.design.headingFont} onChange={event => update({ headingFont: event.target.value as ThemeFont })}>{THEME_FONTS.map(font => <option value={font.id} key={font.id}>{font.name}</option>)}</select></label></fieldset>
        <p className="theme-field-hint">이미지 JPG·PNG·WebP, 최대 10MB. 저장에 맞게 크기를 줄입니다. 세트를 적용하면 메인 아트는 이 이미지로 고정됩니다.</p>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <button type="submit" className="primary-button theme-save" disabled={working || !draft.name.trim()}>{working ? <LoaderCircle size={15} className="spin" /> : <Save size={15} />}{uploading ? '이미지 준비 중…' : busy ? '저장 중…' : '세트 저장하고 적용'}</button>
      </form><div className="theme-preview-column"><ThemePreview design={draft.design} assets={assets} /><p>미리보기에서 조합을 확인한 뒤 저장하세요.</p></div></div>
    </div>}
    <footer className="dialog-footer"><span>테마는 이 브라우저에 저장됩니다.</span><button className="primary-button" disabled={busy} onClick={onClose}>완료<Check size={16} /></button></footer>
  </Dialog>
}
