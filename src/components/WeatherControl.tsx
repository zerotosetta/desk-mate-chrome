import { useEffect, useRef, useState } from 'react'
import { Check, Cloud, CloudFog, CloudRain, CloudSnow, CloudSun, LoaderCircle, MapPin, Navigation, RefreshCw, Search, Sun } from 'lucide-react'
import { Dialog } from './Dialog'
import type { Workspace } from '../hooks/useWorkspace'
import type { WeatherState } from '../hooks/useWeather'
import { describeWeather, requestWeatherLocation, searchWeatherLocations, WEATHER_CACHE_KEY } from '../lib/weather'
import type { WeatherEffect, WeatherLocation } from '../lib/weather'
import { isExtension, storage } from '../lib/storage'

function WeatherIcon({ code }: { code?: number }) {
  const effect = code === undefined ? 'none' : describeWeather(code).effect
  const Icon = effect === 'snow' ? CloudSnow : effect === 'rain' ? CloudRain : effect === 'fog' ? CloudFog : code === 0 ? Sun : code === 1 || code === 2 ? CloudSun : Cloud
  return <Icon size={17} strokeWidth={1.6} />
}
export function WeatherButton({ workspace, weather, onClick }: { workspace: Workspace; weather: WeatherState; onClick: () => void }) {
  const { location, enabled } = workspace.weatherPreferences
  const label = !location ? '날씨 연결' : !enabled ? '날씨 꺼짐' : weather.error || weather.stale ? '날씨 갱신 필요' : weather.reading ? `${Math.round(weather.reading.temperature)}° · ${describeWeather(weather.reading.code).label}` : '날씨 불러오는 중'
  return <button className="weather-button" aria-label={`날씨 설정 · ${label}`} title={location ? `${location.name} · ${label}` : '현재 위치나 도시를 연결해 날씨 효과 켜기'} disabled={!workspace.ready} onClick={onClick}>
    <WeatherIcon code={weather.reading?.code} /><span>{label}</span>{location && enabled && <small>{location.name.split(' · ')[0]}</small>}
  </button>
}

export function WeatherDialog({ workspace, weather, preview, onPreview, onClose }: { workspace: Workspace; weather: WeatherState; preview: WeatherEffect | null; onPreview: (effect: WeatherEffect | null) => void; onClose: () => void }) {
  const { weatherPreferences: preferences } = workspace
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<WeatherLocation[] | null>(null)
  const [busy, setBusy] = useState<'search' | 'location' | null>(null)
  const [error, setError] = useState('')
  const controller = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort() } }, [])
  async function search() {
    controller.current?.abort()
    const request = new AbortController()
    controller.current = request
    setBusy('search'); setError(''); setResults(null)
    try { const found = await searchWeatherLocations(query, request.signal); if (!request.signal.aborted) setResults(found) }
    catch (cause) { if (!request.signal.aborted) setError(cause instanceof Error && cause.name === 'Error' ? cause.message : '도시를 검색하지 못했어요. 연결을 확인해 주세요.') }
    finally { if (!request.signal.aborted) setBusy(null) }
  }
  async function select(location: WeatherLocation) {
    await workspace.updateWeatherPreferences({ location, enabled: true })
    if (mounted.current) { setResults(null); setError(''); onPreview(null) }
  }
  async function locate() {
    setBusy('location'); setError(''); setResults(null)
    try { const location = await requestWeatherLocation(); if (mounted.current) await select(location) }
    catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : '위치를 확인할 수 없어요.') }
    finally { if (mounted.current) setBusy(null) }
  }
  async function remove() {
    onPreview(null)
    if (await workspace.updateWeatherPreferences({ location: null })) {
      await storage.remove(WEATHER_CACHE_KEY).catch(() => setError('저장된 날씨를 지우지 못했어요. 다시 시도해 주세요.'))
      if (isExtension()) await chrome.permissions.remove({ permissions: ['geolocation'] }).catch(() => {})
    }
  }
  return <Dialog title="날씨와 분위기" description="창밖의 날씨를 나의 공간에도." onClose={onClose} className="weather-dialog">
    <div className="weather-current"><WeatherIcon code={weather.reading?.code} /><div><strong>{preferences.location?.name ?? '날씨를 연결해 보세요'}</strong><p>{weather.reading ? `${weather.reading.temperature.toFixed(1)}°C · ${describeWeather(weather.reading.code).label}` : !preferences.location ? '현재 위치 또는 원하는 도시를 선택해 주세요.' : !preferences.enabled ? '날씨 연동이 꺼져 있어요.' : weather.loading ? '날씨를 가져오고 있어요…' : '날씨 정보를 기다리고 있어요.'}</p>
      {weather.reading && <small>{new Date(weather.reading.measuredAt).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} 기준 · 기기 시간</small>}</div>
      {preferences.location && <button className="icon-button" aria-label="날씨 새로고침" title="날씨 새로고침" disabled={!preferences.enabled || weather.loading} onClick={weather.refresh}><RefreshCw size={17} className={weather.loading ? 'spin' : ''} /></button>}
    </div>
    {(weather.error || weather.stale) && <p className="inline-error" role="status">{weather.error || '최신 날씨를 기다리고 있어요.'} 최신 정보가 없으면 날씨 효과는 쉬어갑니다.</p>}
    <section className="setting-section weather-location-section"><div className="setting-title"><h3>어느 곳의 날씨일까요?</h3></div>
      <p className="weather-help">위치는 버튼을 누를 때 한 번 확인해요. 대략적인 좌표를 저장해 날씨를 조회하며, 이동 시 다시 눌러 주세요.</p>
      <button className="weather-locate" disabled={!!busy} onClick={() => void locate()}>{busy === 'location' ? <LoaderCircle size={16} className="spin" /> : <Navigation size={16} />}현재 위치 사용</button>
      <form className="weather-search" onSubmit={event => { event.preventDefault(); void search() }}><label className="visually-hidden" htmlFor="weather-city">날씨 도시 검색</label><input id="weather-city" value={query} maxLength={120} placeholder="도시 검색 · 서울, 부산, Tokyo…" onChange={event => { controller.current?.abort(); setBusy(null); setQuery(event.target.value); setResults(null) }} disabled={busy === 'location'} /><button className="icon-button" aria-label="도시 검색" title="도시 검색" disabled={!!busy || query.trim().length < 2}>{busy === 'search' ? <LoaderCircle size={17} className="spin" /> : <Search size={17} />}</button></form>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {results && <div className="weather-results" aria-label="도시 검색 결과">{results.length ? results.map((location, index) => <button key={`${location.name}-${index}`} onClick={() => void select(location)}><MapPin size={15} /><span>{location.name}</span></button>) : <p role="status">검색 결과가 없어요. 영문 도시 이름으로도 검색해 보세요.</p>}</div>}
      {preferences.location && <button className="text-button weather-remove" disabled={!!busy} onClick={() => void remove()}>저장된 위치 삭제</button>}
    </section>
    <section className="setting-section"><div className="setting-title"><h3>화면에 스며드는 날씨</h3></div>
      <label className="toggle-setting"><span>날씨 연동<small>비 · 눈 · 안개가 화면 전체에 나타나요</small></span><input type="checkbox" checked={preferences.enabled} onChange={event => { onPreview(null); void workspace.updateWeatherPreferences({ enabled: event.target.checked }) }} /><span className="toggle-track" aria-hidden="true" /></label>
      <label className="range-setting">날씨 효과 강도<span>{preferences.intensity}%</span><input type="range" min="0" max="100" value={preferences.intensity} onChange={event => void workspace.updateWeatherPreferences({ intensity: Number(event.target.value) })} /></label>
      <p className="weather-help">맑거나 흐린 날에는 효과가 없어요. 0%로 설정하면 날씨 정보만 표시합니다.</p>
      <div className="weather-preview" aria-label="날씨 효과 미리보기"><span>효과 미리보기</span>{(['rain', 'snow', 'fog'] as const).map(effect => <button key={effect} aria-pressed={preview === effect} onClick={() => onPreview(preview === effect ? null : effect)}>{({ rain: '비', snow: '눈', fog: '안개' })[effect]}</button>)}</div>
      {preview && <p className="weather-help" role="status">미리보기 중 · 창을 닫으면 실제 날씨로 돌아갑니다.</p>}
      <p className="weather-reduced-motion">기기의 동작 줄이기 설정에 따라 날씨 애니메이션이 꺼져 있어요.</p>
    </section>
    <p className="weather-source">날씨: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> · 15분마다 자동 갱신<br />현재 날씨는 기상 모델 기반으로 실제 상황과 차이가 있을 수 있어요. 도시 검색어와 대략적인 좌표는 Open-Meteo로 전송됩니다.<br />지역 데이터: <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · <a href="WEATHER_SOURCES.txt" target="_blank" rel="noopener noreferrer">출처와 라이선스</a></p>
    <footer className="dialog-footer"><span>{workspace.saveError ? '저장 실패 · 상단에서 다시 시도해 주세요' : workspace.saving ? '저장 중…' : '이 기기에 자동으로 저장돼요'}</span><button className="primary-button" onClick={onClose}>완료<Check size={16} /></button></footer>
  </Dialog>
}
