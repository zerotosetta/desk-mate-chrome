import { ArrowUpRight, Check, Star } from 'lucide-react'
import type { Workspace } from '../hooks/useWorkspace'
import { Dialog } from './Dialog'

export function WisdomBookmarksDialog({ workspace, onClose }: { workspace: Workspace; onClose: () => void }) {
  return <Dialog title="모아둔 문장" description="마음에 머문 말들을 다시 꺼내 보는 곳." onClose={onClose} className="wisdom-bookmarks-dialog">
    {workspace.wisdomBookmarks.length ? <ol className="wisdom-bookmark-list">{workspace.wisdomBookmarks.map(({ wisdom }) => <li key={wisdom.id} data-wisdom-id={wisdom.id}>
      <div><span className="saved-wisdom-kind">{wisdom.kind === 'quote' ? '세계의 명언' : '우리의 속담'}</span><blockquote><p>{wisdom.text}</p></blockquote><div className="saved-wisdom-credit">{wisdom.sourceUrl ? <a href={wisdom.sourceUrl} target="_blank" rel="noopener noreferrer" title={`${wisdom.source} 원문 보기`}>{wisdom.author}<ArrowUpRight size={12} aria-hidden="true" /></a> : <span>{wisdom.author}</span>}</div></div>
      <button className="wisdom-bookmark" type="button" aria-label={`${wisdom.text} 북마크 해제`} title="북마크 해제" aria-pressed="true" onClick={() => void workspace.toggleWisdomBookmark(wisdom.id)}><Star size={20} strokeWidth={1.6} aria-hidden="true" /></button>
    </li>)}</ol> : <div className="wisdom-bookmarks-empty"><Star size={32} strokeWidth={1.3} aria-hidden="true" /><h3>아직 모아둔 문장이 없어요</h3><p>오늘의 문장 오른쪽 별을 눌러<br />오래 기억하고 싶은 말을 담아 보세요.</p></div>}
    <footer className="dialog-footer"><span role="status">{workspace.saveError ? '저장하지 못했어요.' : workspace.saving ? '저장 중…' : `${workspace.wisdomBookmarks.length}개의 문장 · 이 기기에 저장돼요`}</span>{workspace.saveError && <button className="text-button" onClick={workspace.retry}>다시 시도</button>}<button className="primary-button" onClick={onClose}>완료<Check size={16} /></button></footer>
  </Dialog>
}
