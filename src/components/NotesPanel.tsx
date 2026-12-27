import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Download, NotebookPen, Pin, Plus, Trash2, Undo2, X } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { Note, NoteColor } from '../types'
import { relativeTime } from '../lib/feeds'

const colors: { id: NoteColor; label: string }[] = [{ id: 'butter', label: '버터' }, { id: 'sage', label: '세이지' }, { id: 'rose', label: '로즈' }]

export function NotesPanel({ workspace, autoGrow = false }: { workspace: Workspace; autoGrow?: boolean }) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [deleted, setDeleted] = useState<Note | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const shouldFocus = useRef(false)
  const active = workspace.notes.find(note => note.id === activeId) ?? workspace.notes[0]
  const displayedId = active?.id
  useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body || !autoGrow) return
    const resize = () => { body.style.height = 'auto'; body.style.height = `${body.scrollHeight}px` }
    let width = body.clientWidth, frame = 0
    const observer = new ResizeObserver(() => { if (body.clientWidth !== width) { width = body.clientWidth; cancelAnimationFrame(frame); frame = requestAnimationFrame(resize) } })
    observer.observe(body); document.fonts.addEventListener('loadingdone', resize); resize()
    return () => { observer.disconnect(); cancelAnimationFrame(frame); document.fonts.removeEventListener('loadingdone', resize); body.style.height = '' }
  }, [autoGrow, active?.body, displayedId, workspace.settings.clearPanels, workspace.settings.panelTextAdjustments.body, workspace.activeTheme?.design.bodyFont])
  useEffect(() => {
    if (shouldFocus.current && displayedId) { titleRef.current?.focus(); shouldFocus.current = false }
  }, [displayedId])
  function createNote() {
    const note: Note = { id: crypto.randomUUID(), title: '', body: '', color: 'butter', pinned: false, updatedAt: Date.now() }
    shouldFocus.current = true
    workspace.saveNote(note)
    setActiveId(note.id)
  }
  function update(patch: Partial<Note>) {
    if (active) {
      setActiveId(active.id)
      workspace.saveNote({ ...active, ...patch, updatedAt: Date.now() })
    }
  }
  function exportNote() {
    if (!active) return
    const blob = new Blob([`${active.title || '제목 없는 메모'}\n\n${active.body}`], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const title = Array.from(active.title || 'Woori station-메모').map(character => character.charCodeAt(0) < 32 ? '_' : character).join('')
    link.download = `${title.replace(/[<>:"/\\|?*]/g, '_').slice(0, 60)}.txt`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section className="notes-panel" aria-labelledby="notes-title">
    <div className="section-heading"><div><h2 id="notes-title"><NotebookPen size={20} strokeWidth={1.6} />생각의 조각<span className="heading-en">MY NOTES</span></h2><p>잊기 전에, 가볍게 남겨두세요</p></div><button className="icon-button add-note" aria-label="새 메모" title="새 메모" disabled={!workspace.ready} onClick={createNote}><Plus size={18} /></button></div>
    <div className={`note-paper note-${active?.color ?? 'butter'}`}>
      <div className="note-paper-top"><span className="paper-label">A NOTE TO MYSELF</span><span className="paper-count">{String(workspace.notes.length).padStart(2, '0')}</span></div>
      {active ? <>
        {workspace.notes.length > 1 && <nav className="note-tabs" aria-label="메모 목록">{workspace.notes.map(note => <button key={note.id} className={note.id === active.id ? 'active' : ''} aria-pressed={note.id === active.id} onClick={() => setActiveId(note.id)}>{note.pinned && <Pin size={11} />}{note.title || '제목 없는 메모'}</button>)}</nav>}
        <input ref={titleRef} className="note-title" aria-label="메모 제목" placeholder="어떤 생각을 하고 있나요?" maxLength={100} value={active.title} onChange={event => update({ title: event.target.value })} />
        <textarea ref={bodyRef} className="note-body" aria-label="메모 내용" placeholder={'오늘 하고 싶은 일, 문득 떠오른 생각,\n오래 기억하고 싶은 한 문장…'} maxLength={20000} value={active.body} onChange={event => update({ body: event.target.value })} />
        <div className="note-details"><span>{relativeTime(active.updatedAt)} 수정</span><span>{active.body.length.toLocaleString()} / 20,000</span></div>
        <div className="note-toolbar"><div className="note-colors" aria-label="메모 색상">{colors.map(color => <button key={color.id} className={`color-dot color-${color.id}`} title={color.label} aria-label={`${color.label} 메모`} aria-pressed={active.color === color.id} onClick={() => update({ color: color.id })}>{active.color === color.id && <Check size={11} />}</button>)}</div><div className="note-actions"><button className={`icon-button ${active.pinned ? 'is-saved' : ''}`} aria-label={active.pinned ? '메모 고정 해제' : '메모 고정'} aria-pressed={active.pinned} onClick={() => update({ pinned: !active.pinned })}><Pin size={15} fill={active.pinned ? 'currentColor' : 'none'} /></button><button className="icon-button" aria-label="메모 다운로드" title="메모 다운로드" onClick={exportNote}><Download size={15} /></button><button className="icon-button delete-note" aria-label="메모 삭제" title="메모 삭제" onClick={() => { setDeleted(active); workspace.deleteNote(active.id) }}><Trash2 size={15} /></button></div></div>
      </> : <div className="empty-note panel-scroll-region" role="region" aria-label="메모 시작하기" tabIndex={0}><div className="note-doodle" aria-hidden="true"><svg viewBox="0 0 110 90" fill="none"><path d="M28 18l54 5-6 53-54-5 6-53Z" stroke="currentColor" strokeWidth="1.5"/><path d="m39 35 28 3m-30 7 21 2m-22 8 26 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="m75 13 8-5 14 21-8 5-14-21Zm14 21 1 8 7-13M11 32l-5-3m8-8-2-5m84 43 5 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></div><h3>생각이 머무는 곳</h3><p>작은 아이디어도 좋아요.<br />당신의 첫 번째 생각을 남겨보세요.</p><button className="note-create" disabled={!workspace.ready} onClick={createNote}><Plus size={15} />첫 메모 쓰기</button></div>}
    </div>
    <div className={`note-save-state ${workspace.saveError ? 'has-error' : ''}`} role="status"><span className="save-dot" />{workspace.saveError ? '저장하지 못했어요. 상단에서 재시도해 주세요.' : workspace.saving ? '소중한 생각을 저장하고 있어요…' : '메모는 이 브라우저에 자동으로 저장돼요'}</div>
    {deleted && <div className="undo-toast" role="status"><span>메모를 삭제했어요</span><button onClick={() => { workspace.saveNote(deleted); setActiveId(deleted.id); setDeleted(null) }}><Undo2 size={14} />되돌리기</button><button className="icon-button" aria-label="삭제 알림 닫기" onClick={() => setDeleted(null)}><X size={14} /></button></div>}
  </section>
}
