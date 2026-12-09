import { Check, Rss } from 'lucide-react'
import { Dialog } from './Dialog'
import { FEEDS } from '../lib/constants'
import { NEWS_CATEGORIES } from '../data/newsFeeds'
import type { Workspace } from '../hooks/useWorkspace'

export function FeedsDialog({ workspace, onClose }: { workspace: Workspace; onClose: () => void }) {
  const orderedFeeds = NEWS_CATEGORIES.flatMap(category => FEEDS.filter(feed => feed.categoryId === category.id))
  return <Dialog title="어떤 소식이 궁금한가요?" description="관심 있는 소식만 골라 나만의 읽을거리를 만들어보세요." onClose={onClose}>
    <div className="feed-selection-actions"><span>{NEWS_CATEGORIES.length}개 분류 · {FEEDS.length}개 소스</span><div><button className="text-button" disabled={workspace.settings.enabledFeeds.length === FEEDS.length} onClick={() => workspace.updateSettings({ enabledFeeds: FEEDS.map(feed => feed.id) })}>모두 선택</button><button className="text-button" disabled={workspace.settings.enabledFeeds.length === 0} onClick={() => workspace.updateSettings({ enabledFeeds: [] })}>모두 해제</button></div></div>
    <div className="feed-options">{orderedFeeds.map(feed => <label className="feed-option" key={feed.id}><span className="feed-icon" style={{ color: feed.color }}><Rss size={21} /></span><span className="feed-option-copy"><strong>{feed.name}<span>{feed.category}</span></strong><small>{feed.description}</small></span><input type="checkbox" data-feed-id={feed.id} checked={workspace.settings.enabledFeeds.includes(feed.id)} onChange={event => workspace.updateSettings({ enabledFeeds: event.target.checked ? [...workspace.settings.enabledFeeds, feed.id] : workspace.settings.enabledFeeds.filter(id => id !== feed.id) })} /></label>)}</div>
    <p className="feed-note">선택한 RSS에서 최신 소식을 가져옵니다. 정치·사회·생활/문화는 관련 키워드로 모은 소식입니다. 기사를 누르면 원문이 새 탭에서 열려요.</p>
    <footer className="dialog-footer"><span>{workspace.settings.enabledFeeds.length}개의 소스를 구독 중이에요</span><button className="primary-button" onClick={onClose}>완료<Check size={16} /></button></footer>
  </Dialog>
}
