import { useCallback, useEffect, useRef, useState } from 'react'
import { FEEDS } from '../lib/constants'
import { fetchFeed } from '../lib/feeds'
import type { FeedResult } from '../lib/feeds'
import type { FeedId } from '../types'
export function useNews(enabled: FeedId[], ready: boolean) {
  const [results, setResults] = useState<Partial<Record<FeedId, FeedResult>>>({})
  const [loading, setLoading] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const enabledKey = enabled.join(',')
  const refresh = useCallback(async (force = true) => {
    if (!ready) return
    controller.current?.abort()
    const request = new AbortController()
    controller.current = request
    setLoading(true)
    const feeds = FEEDS.filter(feed => enabledKey.split(',').includes(feed.id))
    await Promise.allSettled(feeds.map(async feed => {
      const result = await fetchFeed(feed, force, request.signal)
      if (!request.signal.aborted) setResults(previous => ({ ...previous, [feed.id]: result }))
    }))
    if (!request.signal.aborted) setLoading(false)
  }, [enabledKey, ready])
  useEffect(() => {
    // Cancel the first StrictMode setup before it starts a duplicate request.
    const start = window.setTimeout(() => void refresh(false), 0)
    return () => { window.clearTimeout(start); controller.current?.abort() }
  }, [refresh])
  const active = FEEDS.filter(feed => enabled.includes(feed.id)).flatMap(feed => results[feed.id] ? [results[feed.id]!] : [])
  const seen = new Set<string>()
  const articles = active.flatMap(result => result.articles).filter(article => {
    if (seen.has(article.id)) return false
    seen.add(article.id)
    return true
  }).sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
  return { articles, loading, errors: active.flatMap(result => result.error ? [result.error] : []), refresh }
}
