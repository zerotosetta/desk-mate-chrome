import { useState } from 'react'
import { ArrowUpRight, Bookmark, CheckCheck, ChevronDown, ListFilter, Newspaper, RefreshCw, Rss, SlidersHorizontal, WifiOff } from 'lucide-react'
import { FEEDS } from '../lib/constants'
import { NEWS_CATEGORIES } from '../data/newsFeeds'
import { relativeTime, selectNewsArticles } from '../lib/feeds'
import { useNews } from '../hooks/useNews'
import type { Workspace } from '../hooks/useWorkspace'
import type { NewsCategoryId } from '../types'
import { matchesNews } from '../lib/personalization'
import { NewsPreferencesDialog } from './NewsPreferencesDialog'

type Filter = 'all' | NewsCategoryId | 'saved'
const NEWS_BATCH_SIZE = 10
const filters: { id: Filter; label: string }[] = [{ id: 'all', label: '전체' }, ...NEWS_CATEGORIES.map(({ id, label }) => ({ id, label })), { id: 'saved', label: '저장한 소식' }]

export function NewsPanel({ workspace, onManage }: { workspace: Workspace; onManage: () => void }) {
  const { articles, loading, errors: feedErrors, refresh } = useNews(workspace.settings.enabledFeeds, workspace.ready)
  const [filter, setFilter] = useState<Filter>('all')
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const preferenceKey = `${filter}:${workspace.settings.enabledFeeds.join(',')}:${JSON.stringify(workspace.newsPreferences)}`
  const [pagination, setPagination] = useState({ key: '', count: NEWS_BATCH_SIZE })
  const limit = pagination.key === preferenceKey ? pagination.count : NEWS_BATCH_SIZE
  const isRead = (id: string) => workspace.readArticles.has(encodeURIComponent(id))
  const categoryItems = selectNewsArticles(articles, filter === 'saved' ? 'all' : filter)
  const categoryFeeds = FEEDS.filter(feed => filter === 'all' || filter === 'saved' || feed.categoryId === filter)
  const sourceCount = categoryFeeds.filter(feed => workspace.settings.enabledFeeds.includes(feed.id)).length
  const categoryDisabled = filter !== 'all' && filter !== 'saved' && sourceCount === 0
  const categoryLabel = NEWS_CATEGORIES.find(category => category.id === filter)?.label ?? ''
  const errors = feedErrors.filter(error => categoryFeeds.some(feed => feed.id === error.feedId)).map(error => error.message)
  const items = filter === 'saved' ? workspace.bookmarks : categoryItems.filter(item => matchesNews(item, workspace.newsPreferences, isRead(item.id)))
  const preferences = workspace.newsPreferences
  const hasPreferences = !!(preferences.interests.length || preferences.excludedKeywords.length || preferences.excludedSources.length || preferences.hideRead)
  const filteredEmpty = hasPreferences && categoryItems.length > 0 && items.length === 0 && filter !== 'saved'
  const saved = new Set(workspace.bookmarks.map(item => item.id))
  const noSources = workspace.settings.enabledFeeds.length === 0
  return <section className="news-panel" aria-labelledby="news-title">
    <div className="section-heading">
      <div><h2 id="news-title"><Newspaper size={20} strokeWidth={1.6} />오늘의 소식<span className="heading-en">DAILY READS</span></h2><p>세상과 가볍게 연결되는 시간</p></div>
      <div className="section-actions"><button className="text-button manage-feeds" onClick={onManage} disabled={!workspace.ready}><SlidersHorizontal size={14} />구독 관리</button><button className={`icon-button ${loading ? 'is-spinning' : ''}`} aria-label="뉴스 새로고침" title="뉴스 새로고침" disabled={loading || !workspace.ready || noSources} onClick={() => void refresh()}><RefreshCw size={16} /></button></div>
    </div>
    <div className="news-card">
      <nav className="news-filters" aria-label="뉴스 분류">
        {filters.map(item => <button key={item.id} className={`filter-button ${filter === item.id ? 'active' : ''} ${item.id === 'saved' ? 'saved-filter' : ''}`} aria-pressed={filter === item.id} onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })} onClick={() => { setFilter(item.id); setPagination({ key: '', count: NEWS_BATCH_SIZE }) }}>{item.id === 'saved' && <Bookmark size={13} />}{item.label}{item.id === 'saved' && workspace.bookmarks.length > 0 && <span className="filter-count">{workspace.bookmarks.length}</span>}</button>)}
      </nav>
      <div className="news-personal-bar"><button className={`text-button ${hasPreferences ? 'filters-applied' : ''}`} disabled={!workspace.ready} onClick={() => setPreferencesOpen(true)}><ListFilter size={14} />뉴스 맞춤 필터{hasPreferences && <span className="live-dot" />}</button><span>{filter === 'saved' ? '저장 목록은 필터 없이 표시해요' : hasPreferences ? `조건에 맞는 소식 ${items.length}개${preferences.hideRead ? ' · 읽은 기사 숨김' : ''}` : '관심 키워드와 제외 조건을 설정해 보세요'}</span></div>
      <div className="panel-scroll-region news-content" role="region" aria-label="뉴스 목록" tabIndex={0}>
      {filter !== 'saved' && errors.length > 0 && <div className="feed-warning" role="status"><WifiOff size={14} /><span>{errors.join(' ')} 저장된 소식이 있으면 표시합니다.</span></div>}
      {loading && !categoryDisabled && items.length === 0 && filter !== 'saved' ? <div className="news-skeletons" aria-label="뉴스를 불러오는 중" role="status">{Array.from({ length: NEWS_BATCH_SIZE }, (_, index) => <div className="news-skeleton" key={index}><div /><span /><span /></div>)}</div> : items.length > 0 ? <div className="article-list">
        {items.slice(0, limit).map((article, index) => {
          const feed = FEEDS.find(item => item.id === article.feedId)!
          const isSaved = saved.has(article.id)
          const read = isRead(article.id)
          const markOpened = () => { window.setTimeout(() => workspace.markRead(article.id), 0) }
          return <article className={`article-row ${read ? 'article-read' : ''}`} key={article.id}>
            <span className="article-number">{String(index + 1).padStart(2, '0')}</span>
            <div className="article-main"><div className="article-meta"><span className="source-dot" style={{ background: feed.color }} /><span className="article-source">{article.source}</span><span className="meta-separator">·</span><span>{feed.category}</span>{article.publishedAt !== null && <><span className="meta-separator">·</span><time dateTime={new Date(article.publishedAt).toISOString()}>{relativeTime(article.publishedAt)}</time></>}{read && <span className="read-label">읽음</span>}</div><a className="article-link" href={article.url} target="_blank" rel="noopener noreferrer" title={article.title} onClick={markOpened} onAuxClick={event => { if (event.button === 1) markOpened() }}>{article.title}<ArrowUpRight className="article-arrow" size={15} /></a></div>
            <div className="article-actions"><button className={`icon-button bookmark-button ${isSaved ? 'is-saved' : ''}`} aria-label={`${isSaved ? '뉴스 저장 취소' : '뉴스 저장'}: ${article.title}`} aria-pressed={isSaved} disabled={!workspace.ready} onClick={() => workspace.toggleBookmark(article)}><Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} strokeWidth={1.6} /></button><button className={`icon-button ${read ? 'active' : ''}`} aria-label={`${read ? '읽지 않음으로 표시' : '읽음으로 표시'}: ${article.title}`} aria-pressed={read} disabled={!workspace.ready} onClick={() => workspace.markRead(article.id, !read)}><CheckCheck size={15} /></button></div>
          </article>
        })}
      </div> : <div className="empty-state news-empty">
        <span className="empty-icon">{filter === 'saved' ? <Bookmark size={25} strokeWidth={1.4} /> : errors.length ? <WifiOff size={25} strokeWidth={1.4} /> : <Rss size={25} strokeWidth={1.4} />}</span>
        <h3>{filter === 'saved' ? '다시 읽고 싶은 이야기를 모아보세요' : categoryDisabled ? `${categoryLabel} 소식을 구독해 보세요` : filteredEmpty ? '조건에 맞는 소식이 없어요' : errors.length ? '소식을 잠시 가져오지 못했어요' : '아직 모아둔 소식이 없어요'}</h3>
        <p>{filter === 'saved' ? '기사 옆 북마크를 누르면 이곳에 보관됩니다.' : categoryDisabled ? '이 분류의 뉴스 소스가 꺼져 있어요. 구독하면 최신 기사를 모아드려요.' : filteredEmpty ? '관심 키워드나 제외 조건을 바꿔보세요.' : errors.length ? '인터넷 연결을 확인한 뒤 다시 시도해 주세요.' : '구독 관리에서 관심 있는 소식을 선택해 주세요.'}</p>
        {filter !== 'saved' && <button className="secondary-button" disabled={!workspace.ready} onClick={categoryDisabled ? () => void workspace.updateSettings({ enabledFeeds: [...new Set([...workspace.settings.enabledFeeds, ...categoryFeeds.map(feed => feed.id)])] }) : filteredEmpty ? () => setPreferencesOpen(true) : errors.length && !noSources ? () => void refresh() : onManage}>{categoryDisabled ? `${categoryLabel} 소식 구독` : filteredEmpty ? '필터 수정하기' : errors.length && !noSources ? '다시 불러오기' : '소식 선택하기'}</button>}
      </div>}
      </div>
      <div className="news-footer"><span><span className="live-dot" />{filter === 'saved' ? `${items.length}개의 소식을 보관하고 있어요` : `${sourceCount}개의 소스에서 모아보는 이야기`}</span>{items.length > limit ? <button className="text-button" onClick={() => setPagination({ key: preferenceKey, count: limit + NEWS_BATCH_SIZE })}>{Math.min(NEWS_BATCH_SIZE, items.length - limit)}개 더 읽어보기<ChevronDown size={14} /></button> : <span className="footer-label">{filter === 'saved' ? 'SAVED FOR LATER' : 'A MOMENT TO DISCOVER'}</span>}</div>
    </div>
    {preferencesOpen && <NewsPreferencesDialog workspace={workspace} sources={[...new Set(articles.map(article => article.source))].sort()} onClose={() => setPreferencesOpen(false)} />}
  </section>
}
