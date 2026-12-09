import type { Article, Feed, NewsCategoryId } from '../types'
import { FEEDS } from '../data/newsFeeds'
import { isExtension, storage } from './storage'
export const CACHE_TTL = 15 * 60 * 1000
export interface FeedResult { articles: Article[]; fetchedAt: number | null; error: string | null }
interface FeedCache { articles: Article[]; fetchedAt: number }
function childText(element: Element, name: string): string {
  return Array.from(element.children).find(child => child.localName === name)?.textContent?.trim() ?? ''
}
function plainText(html: string): string {
  const document = new DOMParser().parseFromString(html, 'text/html')
  document.querySelectorAll('script, style, iframe, object').forEach(node => node.remove())
  return (document.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}
export function safeArticleUrl(value: string): string | null {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null
  } catch { return null }
}
export function isArticle(value: unknown): value is Article {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<Article>
  const validDate = item.publishedAt === null || (typeof item.publishedAt === 'number' && Number.isFinite(item.publishedAt) && Math.abs(item.publishedAt) <= 8640000000000000)
  return typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string' && !!safeArticleUrl(item.url) && typeof item.source === 'string' && typeof item.summary === 'string' && FEEDS.some(feed => feed.id === item.feedId) && validDate
}
export function selectNewsArticles(articles: Article[], category: NewsCategoryId | 'all'): Article[] {
  const sources = new Set(FEEDS.filter(feed => category === 'all' || feed.categoryId === category).map(feed => feed.id))
  const seen = new Set<string>()
  // Filter before deduplicating: a headline may belong to more than one category.
  return articles.filter(article => {
    if (!sources.has(article.feedId) || seen.has(article.id)) return false
    seen.add(article.id)
    return true
  })
}
export function parseFeed(xml: string, feed: Feed): Article[] {
  const document = new DOMParser().parseFromString(xml, 'application/xml')
  if (document.querySelector('parsererror') || !['rss', 'feed', 'RDF'].includes(document.documentElement.localName)) throw new Error('올바른 RSS 또는 Atom 피드가 아닙니다.')
  const entries = Array.from(document.getElementsByTagName('item')).concat(Array.from(document.getElementsByTagNameNS('*', 'entry')))
  const seen = new Set<string>()
  return entries.flatMap(item => {
    const atomLink = Array.from(item.children).find(child => child.localName === 'link' && (!child.getAttribute('rel') || child.getAttribute('rel') === 'alternate'))
    const url = safeArticleUrl(atomLink?.getAttribute('href') ?? childText(item, 'link'))
    const title = plainText(childText(item, 'title'))
    if (!url || !title || seen.has(url)) return []
    seen.add(url)
    const date = Date.parse(childText(item, 'pubDate') || childText(item, 'published') || childText(item, 'updated') || childText(item, 'date'))
    const source = plainText(childText(item, 'source')) || feed.name
    const cleanTitle = title.endsWith(` - ${source}`) ? title.slice(0, -(source.length + 3)) : title
    return [{ id: url, title: cleanTitle, url, source, feedId: feed.id, publishedAt: Number.isFinite(date) ? date : null, summary: plainText(childText(item, 'description') || childText(item, 'summary')).slice(0, 240) }]
  }).slice(0, 30)
}
export async function fetchFeed(feed: Feed, force: boolean, signal: AbortSignal): Promise<FeedResult> {
  const saved = await storage.get<FeedCache>(`cache:${feed.id}`).catch(() => undefined)
  const cache = saved && Array.isArray(saved.articles) && Number.isFinite(saved.fetchedAt) && saved.articles.every(article => isArticle(article) && article.feedId === feed.id) ? saved : undefined
  if (!force && cache && Date.now() - cache.fetchedAt < CACHE_TTL && Date.now() >= cache.fetchedAt) return { ...cache, error: null }
  try {
    const url = isExtension() ? feed.url : `/feeds/${feed.id}`
    const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]), credentials: 'omit', cache: 'no-store' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const articles = parseFeed(await response.text(), feed)
    const next = { articles, fetchedAt: Date.now() }
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    await storage.set(`cache:${feed.id}`, next).catch(() => undefined)
    return { ...next, error: null }
  } catch (error) {
    if (signal.aborted) throw error
    return { articles: cache?.articles ?? [], fetchedAt: cache?.fetchedAt ?? null, error: `${feed.name}에 연결하지 못했어요.` }
  }
}
export function relativeTime(timestamp: number | null, now = Date.now()): string {
  if (timestamp === null || !Number.isFinite(timestamp)) return ''
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60000))
  if (minutes < 1) return '방금 전'
  if (minutes < 60) return `${minutes}분 전`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 전`
  return `${Math.floor(minutes / 1440)}일 전`
}
