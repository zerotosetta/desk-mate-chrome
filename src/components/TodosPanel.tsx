import { useState } from 'react'
import { Check, CheckCheck, ChevronDown, ListTodo, Pencil, Pin, Plus, Trash2, X } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import type { Todo } from '../types'

export function TodosPanel({ workspace }: { workspace: Workspace }) {
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)
  const [deleted, setDeleted] = useState<Todo | null>(null)
  const pending = workspace.todos.filter(todo => todo.completedAt === null)
  const completed = workspace.todos.filter(todo => todo.completedAt !== null).sort((a, b) => b.completedAt! - a.completedAt!)
  const visible = [...pending, ...(showCompleted ? completed : [])]
  return <section className="todos-panel" aria-labelledby="todos-title">
    <div className="section-heading"><div><h2 id="todos-title"><ListTodo size={20} strokeWidth={1.6} />오늘의 할 일<span className="heading-en">ONE STEP AT A TIME</span></h2><p>{pending.length ? `${pending.length}개의 작은 실천이 기다리고 있어요` : '가볍게 적고, 하나씩 끝내보세요'}</p></div><span className="todo-count">{pending.length}개 남음</span></div>
    <div className="personal-card todo-card">
      <form className="todo-add" onSubmit={event => { event.preventDefault(); if (!text.trim() || !workspace.ready) return; workspace.saveTodo({ id: crypto.randomUUID(), text: text.trim(), pinned: false, createdAt: Date.now(), completedAt: null }); setText('') }}><input aria-label="새 할 일" placeholder="오늘 해내고 싶은 일 하나" value={text} maxLength={200} disabled={!workspace.ready} onChange={event => setText(event.target.value)} /><button className="icon-button" aria-label="할 일 추가" title="할 일 추가" disabled={!text.trim() || !workspace.ready} type="submit"><Plus size={19} /></button></form>
      {visible.length > 0 ? <ul className="todo-list panel-scroll-region" aria-label="할 일 목록" tabIndex={0}>{visible.map(todo => <li key={todo.id} className={`todo-item ${todo.completedAt !== null ? 'completed' : ''}`}>
        <input type="checkbox" aria-label={`${todo.text} 완료`} checked={todo.completedAt !== null} onChange={event => workspace.saveTodo({ ...todo, completedAt: event.target.checked ? Date.now() : null })} />
        {editing?.id === todo.id ? <form className="todo-edit" onSubmit={event => { event.preventDefault(); if (!editing.text.trim()) return; workspace.saveTodo({ ...todo, text: editing.text.trim() }); setEditing(null) }}><input aria-label="할 일 수정 내용" value={editing.text} autoFocus maxLength={200} onChange={event => setEditing({ ...editing, text: event.target.value })} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setEditing(null) } }} /><button className="icon-button" aria-label="할 일 수정 저장" disabled={!editing.text.trim()} type="submit"><Check size={15} /></button><button className="icon-button" aria-label="할 일 수정 취소" type="button" onClick={() => setEditing(null)}><X size={15} /></button></form> : <><span className="todo-text">{todo.pinned && <Pin size={12} fill="currentColor" />}{todo.text}</span><div className="todo-actions"><button className={`icon-button ${todo.pinned ? 'active' : ''}`} aria-label={`${todo.text} 중요 표시`} aria-pressed={todo.pinned} onClick={() => workspace.saveTodo({ ...todo, pinned: !todo.pinned })}><Pin size={14} /></button><button className="icon-button" aria-label={`${todo.text} 수정`} onClick={() => setEditing({ id: todo.id, text: todo.text })}><Pencil size={14} /></button><button className="icon-button" aria-label={`${todo.text} 삭제`} onClick={() => { workspace.deleteTodo(todo.id); setDeleted(todo) }}><Trash2 size={14} /></button></div></>}
      </li>)}</ul> : <div className="todo-empty panel-scroll-region"><CheckCheck size={19} strokeWidth={1.5} /><span>{completed.length ? '남아 있는 할 일을 모두 마쳤어요.' : '첫 할 일을 적으며 하루를 시작해 보세요.'}</span></div>}
      {completed.length > 0 && <button className="completed-toggle text-button" aria-expanded={showCompleted} onClick={() => setShowCompleted(value => !value)}><ChevronDown size={14} />완료한 할 일 {completed.length}개 {showCompleted ? '접기' : '보기'}</button>}
      {deleted && <div className="personal-undo" role="status"><span>할 일을 삭제했어요.</span><button onClick={() => { workspace.saveTodo(deleted); setDeleted(null) }}>할 일 삭제 취소</button></div>}
    </div>
  </section>
}
