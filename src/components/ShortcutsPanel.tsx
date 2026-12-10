import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Folder, FolderPlus, Globe, GripVertical, Link, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { Shortcut, ShortcutFolder } from '../types'
import { faviconUrl, moveBefore, safeSiteUrl } from '../lib/personalization'
import { prepareSiteIcon } from '../lib/image'
import { Dialog } from './Dialog'

const DRAG_TYPE = 'application/x-teum-shortcut'
function SiteIcon({ site }: { site: Pick<Shortcut, 'title' | 'url' | 'icon'> }) {
  const [failed, setFailed] = useState('')
  const source = site.icon || faviconUrl(site.url)
  return <span className="site-icon">{failed === source ? <span aria-hidden="true">{Array.from(site.title || new URL(site.url).hostname)[0]?.toLocaleUpperCase() || <Globe size={24} />}</span> : <img src={source} alt="" width="32" height="32" referrerPolicy="no-referrer" draggable={false} onError={() => setFailed(source)} />}</span>
}

function ShortcutDialog({ workspace, initial, folderId, onClose }: { workspace: Workspace; initial?: Shortcut; folderId: string | null; onClose: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [url, setUrl] = useState(initial?.url ?? '')
  const [previewUrl, setPreviewUrl] = useState(initial?.url ?? '')
  const [folder, setFolder] = useState(initial?.folderId ?? folderId ?? '')
  const [icon, setIcon] = useState(initial?.icon)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const uploadVersion = useRef(0)
  const preview = safeSiteUrl(previewUrl)
  return <Dialog title={initial ? '바로가기 수정' : '사이트 추가'} description="자주 찾는 곳을 아이콘과 함께 모아두세요." onClose={onClose}>
    <form className="personal-form" onSubmit={event => {
      event.preventDefault()
      const safe = safeSiteUrl(url)
      if (!safe) { setError('http 또는 https 웹사이트 주소를 입력해 주세요.'); return }
      if (!title.trim()) { setError('사이트 이름을 입력해 주세요.'); return }
      workspace.saveShortcut({ id: initial?.id ?? crypto.randomUUID(), title: title.trim(), url: safe, folderId: folder || null, position: initial?.position ?? Date.now(), ...(icon ? { icon } : {}) })
      onClose()
    }}>
      <label>사이트 이름<input autoComplete="off" maxLength={40} required value={title} onChange={event => setTitle(event.target.value)} placeholder="예: 나의 작업 공간" /></label>
      <label>웹사이트 주소<input autoComplete="url" inputMode="url" required maxLength={2048} value={url} onChange={event => setUrl(event.target.value)} onBlur={() => setPreviewUrl(url)} placeholder="https://example.com" /></label>
      <label>폴더<select value={workspace.folders.some(item => item.id === folder) ? folder : ''} onChange={event => setFolder(event.target.value)}><option value="">미분류</option>{workspace.folders.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <div className="site-icon-picker">{preview || icon ? <SiteIcon site={{ title, url: preview || 'https://example.com/', icon }} /> : <span className="site-icon"><Globe size={28} /></span>}<div><strong>{icon ? '직접 선택한 아이콘' : '사이트 아이콘 자동 표시'}</strong><p>아이콘이 없으면 기본 아이콘을 표시해요.</p><label className="text-button icon-upload"><Upload size={13} />{busy ? '이미지 준비 중…' : '아이콘 이미지 선택'}<input aria-label="사이트 아이콘 파일" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={async event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        const version = ++uploadVersion.current
        setBusy(true); setError('')
        try { const data = await prepareSiteIcon(file); if (version === uploadVersion.current) setIcon(data) }
        catch (cause) { setError(cause instanceof Error ? cause.message : '아이콘을 준비하지 못했어요.') }
        finally { setBusy(false) }
      }} /></label>{icon && <button type="button" className="text-button" onClick={() => setIcon(undefined)}>자동 아이콘 사용</button>}</div></div>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <footer className="dialog-footer"><span>JPG·PNG·WebP 아이콘 · 최대 2MB</span><button className="primary-button" disabled={busy || !workspace.ready} type="submit">바로가기 저장<Check size={15} /></button></footer>
    </form>
  </Dialog>
}

function FolderDialog({ workspace, initial, onClose }: { workspace: Workspace; initial?: ShortcutFolder; onClose: () => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [error, setError] = useState('')
  return <Dialog title={initial ? '폴더 이름 변경' : '폴더 추가'} description="업무, 공부, 일상처럼 사이트를 분류해 보세요." onClose={onClose}>
    <form className="personal-form" onSubmit={event => {
      event.preventDefault()
      if (!name.trim()) return
      if (workspace.folders.some(item => item.id !== initial?.id && item.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase())) { setError('이미 있는 폴더 이름이에요.'); return }
      workspace.saveFolder({ id: initial?.id ?? crypto.randomUUID(), name: name.trim(), position: initial?.position ?? Date.now() }); onClose()
    }}><label>폴더 이름<input maxLength={24} required value={name} onChange={event => setName(event.target.value)} placeholder="예: 업무" /></label>{error && <p role="alert" className="inline-error">{error}</p>}<footer className="dialog-footer"><span>폴더를 지워도 사이트는 유지돼요.</span><button className="primary-button" type="submit">폴더 저장<Check size={15} /></button></footer></form>
  </Dialog>
}

export function ShortcutsPanel({ workspace }: { workspace: Workspace }) {
  const [selected, setSelected] = useState('all')
  const [editing, setEditing] = useState(false)
  const [dialog, setDialog] = useState<{ type: 'site'; item?: Shortcut } | { type: 'folder'; item?: ShortcutFolder } | null>(null)
  const [deleted, setDeleted] = useState<Shortcut | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  const folderIds = new Set(workspace.folders.map(item => item.id))
  const active = selected === 'all' || selected === 'ungrouped' || folderIds.has(selected) ? selected : 'all'
  const folderOf = (site: Shortcut) => site.folderId && folderIds.has(site.folderId) ? site.folderId : 'ungrouped'
  const sites = workspace.shortcuts.filter(site => active === 'all' || folderOf(site) === active)
  const selectedFolder = workspace.folders.find(item => item.id === active)
  function reorder(id: string, beforeId?: string) {
    const ordered = moveBefore(sites, id, beforeId)
    // Reuse the existing positions so reordering a folder preserves other folders.
    const positions = sites.map(item => item.position)
    if (new Set(positions).size !== positions.length) {
      const all = moveBefore(workspace.shortcuts, id, beforeId)
      all.forEach((item, index) => workspace.saveShortcut({ ...item, position: index * 1024 }))
    } else ordered.forEach((item, index) => { if (item.position !== positions[index]) workspace.saveShortcut({ ...item, position: positions[index]! }) })
  }
  return <section className="shortcuts-panel" aria-labelledby="shortcuts-title">
    <div className="section-heading"><div><h2 id="shortcuts-title"><Link size={19} strokeWidth={1.6} />자주 가는 곳<span className="heading-en">QUICK LINKS</span></h2><p>다음 목적지까지, 한 번의 클릭</p></div><div className="section-actions"><button className="icon-button" aria-label="폴더 추가" title="폴더 추가" disabled={!workspace.ready} onClick={() => setDialog({ type: 'folder' })}><FolderPlus size={17} /></button><button className={`icon-button ${editing ? 'active' : ''}`} aria-label="바로가기 편집" aria-pressed={editing} title="바로가기 편집" onClick={() => setEditing(value => !value)}><Pencil size={16} /></button><button className="icon-button add-note" aria-label="사이트 추가" title="사이트 추가" disabled={!workspace.ready} onClick={() => setDialog({ type: 'site' })}><Plus size={19} /></button></div></div>
    <div className="personal-card shortcuts-card">
      <nav className="folder-tabs" aria-label="바로가기 폴더">{[{ id: 'all', name: '전체 사이트' }, { id: 'ungrouped', name: '미분류' }, ...workspace.folders].map(folder => <button key={folder.id} className={`filter-button ${active === folder.id ? 'active' : ''}`} aria-pressed={active === folder.id} onClick={() => setSelected(folder.id)} onDragOver={event => { if (dragging && folder.id !== 'all') event.preventDefault() }} onDrop={event => {
        event.preventDefault()
        const id = event.dataTransfer.getData(DRAG_TYPE)
        const site = workspace.shortcuts.find(item => item.id === id)
        if (site && folder.id !== 'all') { workspace.saveShortcut({ ...site, folderId: folder.id === 'ungrouped' ? null : folder.id }); setSelected(folder.id) }
        setDragging(null)
      }}>{folder.id !== 'all' && folder.id !== 'ungrouped' && <Folder size={12} />}{folder.name}</button>)}</nav>
      <div className="panel-scroll-region shortcuts-content" role="region" aria-label="사이트 바로가기 목록" tabIndex={0}>
      {editing && <div className="shortcut-edit-hint"><span><GripVertical size={13} />끌어서 순서를 바꾸거나 폴더로 옮기세요.</span>{selectedFolder && <div><button className="text-button" onClick={() => setDialog({ type: 'folder', item: selectedFolder })}>폴더 이름 변경</button><button className="text-button" onClick={() => { workspace.deleteFolder(selectedFolder.id); setSelected('ungrouped') }}>폴더 삭제</button></div>}</div>}
      {sites.length ? <div className="shortcut-grid">{sites.map((site, index) => <article key={site.id} className={`shortcut-item ${dragging === site.id ? 'dragging' : ''}`} draggable={editing} onDragStart={event => { event.dataTransfer.setData(DRAG_TYPE, site.id); event.dataTransfer.effectAllowed = 'move'; setDragging(site.id) }} onDragEnd={() => setDragging(null)} onDragOver={event => { if (dragging) event.preventDefault() }} onDrop={event => { event.preventDefault(); reorder(event.dataTransfer.getData(DRAG_TYPE), site.id); setDragging(null) }}>
        <a href={site.url} target="_blank" rel="noopener noreferrer" draggable={false} className="shortcut-link" title={site.url}><SiteIcon site={site} /><span>{site.title}</span></a>
        {editing && <div className="shortcut-controls"><button className="icon-button" aria-label={`${site.title} 앞으로 이동`} disabled={index === 0} onClick={() => reorder(site.id, sites[index - 1]?.id)}><ArrowLeft size={13} /></button><button className="icon-button" aria-label={`${site.title} 뒤로 이동`} disabled={index === sites.length - 1} onClick={() => reorder(site.id, sites[index + 2]?.id)}><ArrowRight size={13} /></button><button className="icon-button" aria-label={`${site.title} 수정`} onClick={() => setDialog({ type: 'site', item: site })}><Pencil size={13} /></button><button className="icon-button" aria-label={`${site.title} 삭제`} onClick={() => { workspace.deleteShortcut(site.id); setDeleted(site) }}><Trash2 size={13} /></button></div>}
      </article>)}</div> : <div className="compact-empty"><Globe size={26} strokeWidth={1.4} /><p>{active === 'all' ? '매일 찾는 사이트를 가까이 두세요.' : '이 폴더에 사이트를 추가해 보세요.'}</p><button className="secondary-button" disabled={!workspace.ready} onClick={() => setDialog({ type: 'site' })}><Plus size={14} />첫 사이트 추가</button></div>}
      </div>
      {deleted && <div className="personal-undo" role="status"><span>{deleted.title} 바로가기를 삭제했어요.</span><button onClick={() => { workspace.saveShortcut(deleted); setDeleted(null) }}>바로가기 삭제 취소</button></div>}
    </div>
    {dialog?.type === 'site' && <ShortcutDialog workspace={workspace} initial={dialog.item} folderId={folderIds.has(active) ? active : null} onClose={() => setDialog(null)} />}
    {dialog?.type === 'folder' && <FolderDialog workspace={workspace} initial={dialog.item} onClose={() => setDialog(null)} />}
  </section>
}
