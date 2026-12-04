import { isExtension, storage } from './storage'

export type WeatherEffect = 'none' | 'rain' | 'snow' | 'fog'
export interface WeatherLocation { name: string; latitude: number; longitude: number }
export interface WeatherPreferences { enabled: boolean; intensity: number; location: WeatherLocation | null }
export interface WeatherReading {
  locationKey: string; fetchedAt: number; measuredAt: number; temperature: number; code: number
}
export const WEATHER_CACHE_KEY = 'weather:current'
export const WEATHER_TTL = 15 * 60_000
export const WEATHER_MAX_AGE = 60 * 60_000
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {}
const round = (value: number) => Math.round(value * 100) / 100

export function parseWeatherLocation(value: unknown): WeatherLocation | null {
  const data = record(value)
  if (typeof data.name !== 'string' || !data.name.trim() || !finite(data.latitude) || Math.abs(data.latitude) > 90 || !finite(data.longitude) || Math.abs(data.longitude) > 180) return null
  return { name: data.name.trim().slice(0, 120), latitude: round(data.latitude), longitude: round(data.longitude) }
}
export function parseWeatherPreferences(value: unknown): WeatherPreferences {
  const data = record(value)
  return { enabled: data.enabled !== false, intensity: finite(data.intensity) ? Math.round(Math.max(0, Math.min(100, data.intensity))) : 45, location: parseWeatherLocation(data.location) }
}
export const weatherLocationKey = (location: WeatherLocation) => `${round(location.latitude)},${round(location.longitude)}`

export function describeWeather(code: number): { label: string; effect: WeatherEffect } {
  if ([45, 48].includes(code)) return { label: '안개', effect: 'fog' }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: '눈', effect: 'snow' }
  if ([51, 53, 55, 56, 57].includes(code)) return { label: '이슬비', effect: 'rain' }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: '비', effect: 'rain' }
  if ([95, 96, 97, 99].includes(code)) return { label: '뇌우', effect: 'rain' }
  return { label: ({ 0: '맑음', 1: '대체로 맑음', 2: '구름 조금', 3: '흐림' } as Record<number, string>)[code] ?? '날씨 정보 없음', effect: 'none' }
}
const validCode = (code: unknown): code is number => finite(code) && describeWeather(code).label !== '날씨 정보 없음'
export function parseWeatherResponse(value: unknown, location: WeatherLocation, now = Date.now()): WeatherReading {
  const data = record(record(value).current)
  if (!finite(data.time) || !finite(data.temperature_2m) || Math.abs(data.temperature_2m) > 100 || !validCode(data.weather_code)) throw new Error('날씨 응답을 확인할 수 없어요.')
  const measuredAt = data.time * 1000
  if (measuredAt > now + WEATHER_TTL || now - measuredAt >= WEATHER_MAX_AGE) throw new Error('최신 날씨가 아직 도착하지 않았어요.')
  return { locationKey: weatherLocationKey(location), fetchedAt: now, measuredAt, temperature: data.temperature_2m, code: data.weather_code }
}
export function parseWeatherCache(value: unknown, location: WeatherLocation, now = Date.now()): WeatherReading | null {
  const data = record(value)
  if (data.locationKey !== weatherLocationKey(location) || !finite(data.fetchedAt) || data.fetchedAt > now || now - data.fetchedAt >= WEATHER_MAX_AGE || !finite(data.measuredAt) || data.measuredAt > now + WEATHER_TTL || now - data.measuredAt >= WEATHER_MAX_AGE || !finite(data.temperature) || Math.abs(data.temperature) > 100 || !validCode(data.code)) return null
  return data as unknown as WeatherReading
}

async function fetchJson(url: URL, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]), mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error(response.status === 429 ? '날씨 요청이 많아요. 잠시 후 다시 시도해 주세요.' : '날씨 서비스에 연결하지 못했어요.')
  return response.json()
}
export async function loadWeather(location: WeatherLocation, signal: AbortSignal, force = false): Promise<WeatherReading> {
  const requestedAt = Date.now()
  const load = async () => {
    signal.throwIfAborted()
    const cache = parseWeatherCache(await storage.get(WEATHER_CACHE_KEY).catch(() => undefined), location)
    // Share a 15-minute cache across tabs, including requests queued behind the lock.
    if (cache && requestedAt - cache.fetchedAt < (force ? 5_000 : WEATHER_TTL)) return cache
    const url = new URL('https://api.open-meteo.com/v1/forecast')
    url.search = new URLSearchParams({ latitude: String(location.latitude), longitude: String(location.longitude), current: 'temperature_2m,weather_code', timeformat: 'unixtime', timezone: 'auto', forecast_days: '1' }).toString()
    const result = parseWeatherResponse(await fetchJson(url, signal), location)
    signal.throwIfAborted()
    await storage.set(WEATHER_CACHE_KEY, result).catch(() => { /* Weather still works when the optional cache is full. */ })
    return result
  }
  return navigator.locks ? navigator.locks.request('teum-weather', { signal }, load) : load()
}
export async function searchWeatherLocations(query: string, signal: AbortSignal): Promise<WeatherLocation[]> {
  if (query.trim().length < 2) throw new Error('도시 이름을 두 글자 이상 입력해 주세요.')
  // GeoNames indexes the Korean capital as 서울특별시; the common two-character
  // abbreviation is an exact-match query and otherwise returns no results.
  const [city, ...qualifiers] = query.trim().split(',')
  const name = [city.trim() === '서울' || city.trim() === '서울시' ? '서울특별시' : city.trim(), ...qualifiers].join(',')
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: name.slice(0, 120), count: '6', language: 'ko', format: 'json' }).toString()
  const data = record(await fetchJson(url, signal))
  return Array.isArray(data.results) ? data.results.flatMap(value => {
    const item = record(value)
    const name = [...new Set([item.name, item.admin1, item.country].filter(part => typeof part === 'string' && part))].join(' · ')
    const location = parseWeatherLocation({ name, latitude: item.latitude, longitude: item.longitude })
    return location ? [location] : []
  }) : []
}
export async function requestWeatherLocation(): Promise<WeatherLocation> {
  // Request the optional Chrome permission directly from the button's user gesture.
  if (isExtension() && !await chrome.permissions.request({ permissions: ['geolocation'] })) throw new Error('위치 권한이 꺼져 있어요. 도시 검색으로도 연결할 수 있어요.')
  if (!navigator.geolocation) throw new Error('위치를 사용할 수 없어요. 도시를 검색해 주세요.')
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    position => resolve({ name: '현재 위치', latitude: round(position.coords.latitude), longitude: round(position.coords.longitude) }),
    error => reject(new Error(error.code === 1 ? '위치 권한이 꺼져 있어요. 도시 검색으로도 연결할 수 있어요.' : '현재 위치를 찾지 못했어요. 도시를 검색해 주세요.')),
    { enableHighAccuracy: false, timeout: 12_000, maximumAge: 300_000 },
  ))
}
