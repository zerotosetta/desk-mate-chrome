import { useEffect, useState } from 'react'
import { storage } from '../lib/storage'
import { describeWeather, loadWeather, parseWeatherCache, WEATHER_CACHE_KEY, weatherLocationKey } from '../lib/weather'
import type { WeatherPreferences, WeatherReading } from '../lib/weather'

export function useWeather(preferences: WeatherPreferences, ready: boolean) {
  const [reading, setReading] = useState<WeatherReading | null>(null)
  const [failure, setFailure] = useState({ key: '', message: '' })
  const [loading, setLoading] = useState(false)
  const [refreshId, setRefreshId] = useState(0)
  const [now, setNow] = useState(Date.now)
  const { enabled, location } = preferences
  const key = location ? weatherLocationKey(location) : ''
  const error = failure.key === key ? failure.message : ''
  useEffect(() => {
    if (!ready || !enabled || !location) return
    const controller = new AbortController()
    let inFlight = false
    let lastAttempt = 0
    async function update(force = false) {
      if (inFlight || document.hidden || !location || controller.signal.aborted) return
      const time = Date.now()
      setNow(time)
      if (!force && time - lastAttempt < 60_000) return
      lastAttempt = time
      inFlight = true
      setLoading(true)
      try {
        const result = await loadWeather(location, controller.signal, force)
        if (!controller.signal.aborted) { setReading(result); setFailure({ key, message: '' }); setNow(Date.now()) }
      } catch (cause) {
        if (!controller.signal.aborted) setFailure({ key, message: cause instanceof Error && cause.name === 'Error' ? cause.message : '날씨를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.' })
      } finally { inFlight = false; if (!controller.signal.aborted) setLoading(false) }
    }
    void update(refreshId > 0)
    const visible = () => { if (!document.hidden) { setNow(Date.now()); void update() } }
    const online = () => { lastAttempt = 0; void update() }
    const unsubscribe = storage.subscribe(changes => {
      if (!(WEATHER_CACHE_KEY in changes)) return
      const cached = parseWeatherCache(changes[WEATHER_CACHE_KEY], location)
      if (cached) { setReading(cached); setFailure({ key, message: '' }); setNow(Date.now()) }
    })
    const interval = window.setInterval(() => { setNow(Date.now()); void update() }, 60_000)
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('online', online)
    return () => { controller.abort(); window.clearInterval(interval); unsubscribe(); document.removeEventListener('visibilitychange', visible); window.removeEventListener('online', online) }
    // Location labels and intensity do not affect the request or refresh timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, enabled, key, refreshId])
  const current = location ? parseWeatherCache(reading, location, now) : null
  const unavailable = !!location && enabled && !loading && !current
  return {
    reading: current, loading: enabled && !!location && loading,
    error: enabled && location ? error : '',
    stale: unavailable && !error,
    effect: enabled && current && !error ? describeWeather(current.code).effect : 'none' as const,
    refresh: () => setRefreshId(value => value + 1),
  }
}
export type WeatherState = ReturnType<typeof useWeather>
