import { test, expect, chromium } from '@playwright/test'
import type { Page } from '@playwright/test'
import { resolve } from 'node:path'

const city = { name: '서울 · 대한민국', latitude: 37.57, longitude: 126.98 }
const forecast = (code: number, time = Date.now()) => ({ current: { time: Math.floor(time / 1000), temperature_2m: 7.5, weather_code: code } })
async function openWeather(page: Page) { await page.getByRole('button', { name: /^날씨 설정/ }).click() }
test.beforeEach(async ({ context }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
})

test('connects a city, shares cached rain across tabs, allows clicks and removes location data', async ({ page, context }) => {
  let requests = 0
  await context.route('https://geocoding-api.open-meteo.com/**', route => route.fulfill({ json: { results: [{ name: '서울', country: '대한민국', latitude: 37.5665, longitude: 126.978 }] } }))
  await context.route('https://api.open-meteo.com/**', async route => { requests++; await route.fulfill({ json: forecast(63) }) })
  await page.goto('/')
  await expect(page.getByRole('button', { name: '날씨 설정 · 날씨 연결' })).toBeVisible()
  expect(requests).toBe(0)
  await openWeather(page)
  await page.getByRole('textbox', { name: '날씨 도시 검색' }).fill('서울')
  await page.getByRole('button', { name: '도시 검색', exact: true }).click()
  await page.getByRole('button', { name: '서울 · 대한민국', exact: true }).click()
  await expect(page.locator('.weather-current')).toContainText('7.5°C · 비')
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'rain')
  await expect(page.locator('.weather-effects')).toHaveCSS('pointer-events', 'none')
  await page.getByRole('textbox', { name: '새 할 일', exact: true }).fill('비가 와도 입력 가능')
  await page.getByRole('button', { name: '할 일 추가', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: '비가 와도 입력 가능 완료', exact: true })).toBeVisible()
  const second = await context.newPage()
  await second.goto('/')
  await expect(second.locator('.weather-effects')).toHaveAttribute('data-weather', 'rain')
  expect(requests).toBe(1)
  await openWeather(second)
  await second.getByRole('checkbox', { name: /날씨 연동/ }).uncheck()
  await expect(page.locator('.weather-effects')).toHaveCount(0)
  await second.getByRole('button', { name: '저장된 위치 삭제' }).click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('teum:weather:current'))).toBeNull()
  await expect(page.getByRole('button', { name: '날씨 설정 · 날씨 연결' })).toBeVisible()
})

test('renders snow and fog, restores real weather after preview, respects intensity and reduced motion', async ({ page, context }) => {
  await page.addInitScript(location => { localStorage.setItem('teum:weatherPreferences', JSON.stringify({ enabled: true, intensity: 55, location })) }, city)
  await context.route('https://api.open-meteo.com/**', route => route.fulfill({ json: forecast(73) }))
  await page.goto('/')
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'snow')
  await openWeather(page)
  await page.getByRole('button', { name: '안개', exact: true }).click()
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'fog')
  await expect(page.getByText('미리보기 중 · 창을 닫으면 실제 날씨로 돌아갑니다.')).toBeVisible()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'snow')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.weather-effects')).toBeHidden()
  await openWeather(page)
  await expect(page.locator('.weather-reduced-motion')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('slider', { name: /날씨 효과 강도/ }).fill('0')
  await expect(page.locator('.weather-effects')).toHaveCount(0)
  await page.getByRole('slider', { name: /날씨 효과 강도/ }).fill('55')
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.reload()
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'snow')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('button', { name: /^날씨 설정/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('automatically refreshes WMO conditions and stops effects when a refresh fails', async ({ page, context }) => {
  await page.clock.install()
  await page.addInitScript(location => { localStorage.setItem('teum:weatherPreferences', JSON.stringify({ enabled: true, intensity: 45, location })) }, city)
  let code = 45
  let failed = false
  await context.route('https://api.open-meteo.com/**', async route => {
    if (failed) await route.abort()
    else await route.fulfill({ json: forecast(code, await page.evaluate(() => Date.now())) })
  })
  await page.goto('/')
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'fog')
  code = 0
  await page.clock.fastForward(16 * 60_000)
  await expect(page.getByRole('button', { name: /날씨 설정.*맑음/ })).toBeVisible()
  await expect(page.locator('.weather-effects')).toHaveCount(0)
  code = 73
  await page.clock.fastForward(16 * 60_000)
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'snow')
  failed = true
  await page.clock.fastForward(16 * 60_000)
  await expect(page.getByRole('button', { name: '날씨 설정 · 날씨 갱신 필요' })).toBeVisible()
  await expect(page.locator('.weather-effects')).toHaveCount(0)
  failed = false
  await openWeather(page)
  await page.getByRole('button', { name: '날씨 새로고침' }).click()
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'snow')
})

test('uses rounded device coordinates only on request and falls back to city search after denial', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 37.566535, longitude: 126.977969 })
  let url = ''
  await context.route('https://api.open-meteo.com/**', async route => { url = route.request().url(); await route.fulfill({ json: forecast(0) }) })
  await page.goto('/')
  await openWeather(page)
  await page.getByRole('button', { name: '현재 위치 사용' }).click()
  await expect(page.locator('.weather-current')).toContainText('7.5°C · 맑음')
  expect(new URL(url).searchParams.get('latitude')).toBe('37.57')
  expect(new URL(url).searchParams.get('longitude')).toBe('126.98')
  await page.getByRole('button', { name: '저장된 위치 삭제' }).click()
  await context.clearPermissions()
  await page.getByRole('button', { name: '현재 위치 사용' }).click()
  await expect(page.getByRole('alert')).toContainText('도시 검색으로도 연결')
  await expect(page.getByRole('textbox', { name: '날씨 도시 검색' })).toBeEnabled()
})

test('discards an old city response after switching locations', async ({ page, context }) => {
  let finishOld: (() => void) | undefined
  let started = false
  await page.addInitScript(location => { if (!localStorage.getItem('teum:weatherPreferences')) localStorage.setItem('teum:weatherPreferences', JSON.stringify({ enabled: true, intensity: 45, location })) }, city)
  await context.route('https://api.open-meteo.com/**', async route => {
    if (new URL(route.request().url()).searchParams.get('latitude') === '37.57') {
      started = true
      await new Promise<void>(resolve => { finishOld = resolve })
      await route.fulfill({ json: forecast(73) }).catch(() => {})
    } else await route.fulfill({ json: forecast(45) })
  })
  await context.route('https://geocoding-api.open-meteo.com/**', route => route.fulfill({ json: { results: [{ name: '부산', country: '대한민국', latitude: 35.18, longitude: 129.08 }] } }))
  await page.goto('/')
  await expect.poll(() => started).toBe(true)
  await openWeather(page)
  await page.getByRole('textbox', { name: '날씨 도시 검색' }).fill('부산')
  await page.getByRole('button', { name: '도시 검색', exact: true }).click()
  await page.getByRole('button', { name: '부산 · 대한민국', exact: true }).click()
  await expect(page.locator('.weather-current')).toContainText('7.5°C · 안개')
  finishOld!()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'fog')
  await page.reload()
  await expect(page.getByRole('button', { name: /날씨 설정.*안개/ })).toContainText('부산')
})

test('packaged extension connects through CSP without mandatory location or weather host permissions', async () => {
  const extension = resolve('dist')
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', headless: true, args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`] })
  try {
    await context.route(/https:\/\/(news\.google\.com|feeds\.feedburner\.com|feeds\.bbci\.co\.uk)\//, route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
    let requests = 0
    await context.route('https://geocoding-api.open-meteo.com/**', route => route.fulfill({ json: { results: [{ name: '서울', country: '대한민국', latitude: 37.5665, longitude: 126.978 }] } }))
    await context.route('https://api.open-meteo.com/**', async route => { requests++; await route.fulfill({ json: forecast(61) }) })
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('chrome://newtab/')
    await expect(page.getByRole('button', { name: '날씨 설정 · 날씨 연결' })).toBeVisible()
    const manifest = await page.evaluate(() => chrome.runtime.getManifest())
    expect(manifest.optional_permissions).toEqual(['geolocation'])
    expect(manifest.permissions).not.toContain('geolocation')
    expect(manifest.host_permissions).not.toContain('https://api.open-meteo.com/*')
    expect(await page.evaluate(() => chrome.permissions.contains({ permissions: ['geolocation'] }))).toBe(false)
    expect(requests).toBe(0)
    await openWeather(page)
    await page.getByRole('textbox', { name: '날씨 도시 검색' }).fill('서울')
    await page.getByRole('button', { name: '도시 검색', exact: true }).click()
    await page.getByRole('button', { name: '서울 · 대한민국', exact: true }).click()
    await expect(page.locator('.weather-current')).toContainText('7.5°C · 비')
    await page.getByRole('button', { name: '완료', exact: true }).click()
    await expect(page.locator('.weather-effects')).toHaveAttribute('data-weather', 'rain')
    const second = await context.newPage()
    await second.goto('chrome://newtab/')
    await expect(second.locator('.weather-effects')).toHaveAttribute('data-weather', 'rain')
    expect(requests).toBe(1)
    await openWeather(second)
    await second.getByRole('button', { name: '저장된 위치 삭제' }).click()
    await expect(page.getByRole('button', { name: '날씨 설정 · 날씨 연결' })).toBeVisible()
    expect(await page.evaluate(async () => (await chrome.storage.local.get('teum:weather:current'))['teum:weather:current'])).toBeUndefined()
    expect(errors).toEqual([])
  } finally { await context.close() }
})
