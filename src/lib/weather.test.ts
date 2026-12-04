import { afterEach, describe, expect, it, vi } from 'vitest'
import { describeWeather, loadWeather, parseWeatherCache, parseWeatherLocation, parseWeatherPreferences, parseWeatherResponse, requestWeatherLocation, searchWeatherLocations, WEATHER_CACHE_KEY, WEATHER_MAX_AGE, WEATHER_TTL } from './weather'
import { storage } from './storage'

const location = { name: '서울', latitude: 37.57, longitude: 126.98 }
const now = Date.now()
const response = (code = 63, time = now) => ({ current: { weather_code: code, temperature_2m: 8.4, time: Math.floor(time / 1000) } })
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear() })

describe('current weather', () => {
  it('rounds coordinates and restores safe defaults without guessing a location', () => {
    expect(parseWeatherPreferences(null)).toEqual({ enabled: true, intensity: 45, location: null })
    expect(parseWeatherPreferences({ enabled: false, intensity: 300, location: { ...location, latitude: 37.566535, longitude: 126.977969 } })).toEqual({ enabled: false, intensity: 100, location })
    for (const value of [null, {}, { ...location, latitude: 91 }, { ...location, longitude: -181 }, { ...location, latitude: NaN }, { ...location, longitude: '126' }, { ...location, name: '' }]) expect(parseWeatherLocation(value)).toBeNull()
  })
  it('maps all documented WMO precipitation and fog codes, including heavy thunderstorms', () => {
    for (const code of [45, 48]) expect(describeWeather(code).effect).toBe('fog')
    for (const code of [71, 73, 75, 77, 85, 86]) expect(describeWeather(code).effect).toBe('snow')
    for (const code of [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99]) expect(describeWeather(code).effect).toBe('rain')
    for (const code of [0, 1, 2, 3, 999]) expect(describeWeather(code).effect).toBe('none')
  })
  it('rejects missing, invalid, stale and future weather without rendering misleading effects', () => {
    expect(parseWeatherResponse(response(73), location, now)).toMatchObject({ code: 73, temperature: 8.4, locationKey: '37.57,126.98' })
    for (const value of [{}, response(999), response(0, now - WEATHER_MAX_AGE), response(63, now + WEATHER_TTL * 2), { current: { ...response().current, temperature_2m: null } }]) expect(() => parseWeatherResponse(value, location, now)).toThrow()
    const cache = parseWeatherResponse(response(), location, now)
    expect(parseWeatherCache(cache, location, now + WEATHER_TTL)).toEqual(cache)
    expect(parseWeatherCache(cache, { ...location, latitude: 35 }, now)).toBeNull()
    expect(parseWeatherCache(cache, location, now + WEATHER_MAX_AGE)).toBeNull()
    expect(parseWeatherCache({ ...cache, fetchedAt: now + 1 }, location, now)).toBeNull()
  })
  it('reuses a fresh cache and requests only approximate coordinates without credentials', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(response()), { status: 200 }))
    vi.stubGlobal('fetch', fetcher)
    const result = await loadWeather(location, new AbortController().signal)
    await loadWeather(location, new AbortController().signal)
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, options] = fetcher.mock.calls[0]!
    expect(String(url)).toContain('latitude=37.57&longitude=126.98')
    expect(options).toMatchObject({ credentials: 'omit', mode: 'cors', referrerPolicy: 'no-referrer' })
    expect(await storage.get(WEATHER_CACHE_KEY)).toEqual(result)
  })
  it('refreshes expired data, respects cancellation and reports rate limits', async () => {
    await storage.set(WEATHER_CACHE_KEY, parseWeatherResponse(response(71, now - WEATHER_TTL - 1000), location, now - WEATHER_TTL - 1000))
    const fetcher = vi.fn().mockResolvedValue(new Response('', { status: 429 }))
    vi.stubGlobal('fetch', fetcher)
    await expect(loadWeather(location, new AbortController().signal)).rejects.toThrow('요청이 많아요')
    const controller = new AbortController(); controller.abort()
    await expect(loadWeather(location, controller.signal)).rejects.toThrow()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('keeps ambiguous city names distinguishable and discards malformed results', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ results: [
      { name: '서울', admin1: '서울', country: '대한민국', latitude: 37.5665, longitude: 126.978 },
      { name: 'Invalid', latitude: 200, longitude: 0 },
    ] }))))
    expect(await searchWeatherLocations('서울', new AbortController().signal)).toEqual([{ ...location, name: '서울 · 대한민국' }])
    expect(new URL(String(vi.mocked(fetch).mock.calls[0]![0])).searchParams.get('name')).toBe('서울특별시')
    await expect(searchWeatherLocations('x', new AbortController().signal)).rejects.toThrow('두 글자')
  })
  it('does not read device location when the optional extension permission is denied', async () => {
    const permission = vi.fn().mockResolvedValue(false)
    const locate = vi.fn()
    vi.stubGlobal('chrome', { storage: { local: {} }, permissions: { request: permission } })
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: locate } })
    await expect(requestWeatherLocation()).rejects.toThrow('도시 검색으로도 연결')
    expect(permission).toHaveBeenCalledWith({ permissions: ['geolocation'] })
    expect(locate).not.toHaveBeenCalled()
  })
})
