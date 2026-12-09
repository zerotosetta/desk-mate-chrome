import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FEEDS } from './constants'
import { CACHE_TTL, fetchFeed, isArticle, parseFeed, relativeTime, safeArticleUrl, selectNewsArticles } from './feeds'
import { storage } from './storage'

const rss = '<rss version="2.0"><channel><item><title><![CDATA[읽고 싶은 &amp; 새로운 소식 - 매체]]></title><link>https://example.com/story</link><source>매체</source><pubDate>Fri, 27 Nov 2026 00:00:00 GMT</pubDate><description><![CDATA[<b>안전한 본문</b><script>alert(1)</script>]]></description></item></channel></rss>'
describe('RSS and Atom parsing', () => {
  it('decodes text, extracts source, removes title suffix and does not retain executable HTML', () => {
    const [article] = parseFeed(rss, FEEDS[0])
    expect(article.title).toBe('읽고 싶은 & 새로운 소식')
    expect(article.summary).toBe('안전한 본문')
    expect(article.source).toBe('매체')
    expect(article.publishedAt).toBe(Date.parse('2026-11-27T00:00:00Z'))
  })
  it('supports namespaced Atom feeds, alternate links and invalid dates', () => {
    const atom = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>새 기술</title><link rel="self" href="https://example.com/api"/><link rel="alternate" href="https://example.com/tech"/><updated>invalid</updated><summary>내용</summary></entry></feed>'
    expect(parseFeed(atom, FEEDS[1])).toEqual([expect.objectContaining({ url: 'https://example.com/tech', publishedAt: null, source: 'GeekNews' })])
  })
  it('deduplicates URLs and rejects dangerous, relative and credentialed links', () => {
    const links = ['https://example.com/ok', 'https://example.com/ok', 'javascript:alert(1)', 'data:text/html,bad', '/relative', 'https://user:secret@example.com/']
    const xml = `<rss><channel>${links.map(link => `<item><title>제목</title><link>${link}</link></item>`).join('')}</channel></rss>`
    expect(parseFeed(xml, FEEDS[0])).toHaveLength(1)
    expect(safeArticleUrl('javascript:alert(1)')).toBeNull()
  })
  it('rejects malformed XML and HTML error pages but accepts empty valid feeds', () => {
    expect(() => parseFeed('<rss><broken>', FEEDS[0])).toThrow()
    expect(() => parseFeed('<html><body>Service error</body></html>', FEEDS[0])).toThrow()
    expect(parseFeed('<rss><channel/></rss>', FEEDS[0])).toEqual([])
  })
  it('ignores corrupt persisted articles with missing fields or impossible dates', () => {
    const article = parseFeed(rss, FEEDS[0])[0]
    expect(isArticle(article)).toBe(true)
    expect(isArticle({ ...article, publishedAt: 1e20 })).toBe(false)
    expect(isArticle({ ...article, publishedAt: Number.NaN })).toBe(false)
    expect(isArticle({ ...article, url: 'javascript:alert(1)' })).toBe(false)
    expect(isArticle({ title: 'broken' })).toBe(false)
  })
  it('accepts articles from every configured source while rejecting unknown sources', () => {
    for (const feed of FEEDS) expect(isArticle(parseFeed(rss, feed)[0])).toBe(true)
    expect(isArticle({ ...parseFeed(rss, FEEDS[0])[0], feedId: 'untrusted' })).toBe(false)
  })
  it('keeps a shared headline in each category and deduplicates only within the selected view', () => {
    const articles = FEEDS.flatMap(feed => parseFeed(rss, feed))
    expect(selectNewsArticles(articles, 'all')).toHaveLength(1)
    for (const category of ['politics', 'economy', 'society', 'world', 'tech', 'science', 'culture', 'entertainment', 'sports', 'health'] as const) {
      const selected = selectNewsArticles(articles, category)
      expect(selected).toHaveLength(1)
      expect(FEEDS.find(feed => feed.id === selected[0].feedId)?.categoryId).toBe(category)
    }
  })
})
describe('feed loading and offline cache', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.unstubAllGlobals())
  it('reuses fresh cache without a network request', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await storage.set('cache:general', { articles: parseFeed(rss, FEEDS[0]), fetchedAt: Date.now() })
    const result = await fetchFeed(FEEDS[0], false, new AbortController().signal)
    expect(result.articles).toHaveLength(1)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('restores cached news for newly added categories', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const feed = FEEDS.find(item => item.id === 'sports')!
    await storage.set('cache:sports', { articles: parseFeed(rss, feed), fetchedAt: Date.now() })
    expect((await fetchFeed(feed, false, new AbortController().signal)).articles).toHaveLength(1)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('retains stale stories and reports a source error when offline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    await storage.set('cache:general', { articles: parseFeed(rss, FEEDS[0]), fetchedAt: Date.now() - CACHE_TTL - 1 })
    const result = await fetchFeed(FEEDS[0], false, new AbortController().signal)
    expect(result.articles).toHaveLength(1)
    expect(result.error).toContain('Google 뉴스')
  })
  it('forced refresh fetches new data and replaces cache', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: async () => rss }))
    const result = await fetchFeed(FEEDS[0], true, new AbortController().signal)
    expect(result.error).toBeNull()
    expect(result.articles).toHaveLength(1)
    expect(await storage.get('cache:general')).toEqual({ articles: result.articles, fetchedAt: result.fetchedAt })
  })
})
it('handles absent and future timestamps without negative display values', () => {
  expect(relativeTime(null)).toBe('')
  expect(relativeTime(2000, 1000)).toBe('방금 전')
  expect(relativeTime(0, 7200000)).toBe('2시간 전')
})
