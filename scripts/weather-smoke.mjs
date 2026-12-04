// Isolated live API/CORS check followed by deterministic visual fixtures.
// This never reads or writes a user's browser profile.
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
const output = resolve('artifacts/weather')
mkdirSync(output, { recursive: true })
const extension = resolve('dist')
const context = await chromium.launchPersistentContext('', { channel: 'chromium', headless: true, viewport: { width: 1440, height: 1000 }, args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`] })
try {
  await context.route(/https:\/\/(news\.google\.com|feeds\.feedburner\.com|feeds\.bbci\.co\.uk)\//, route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
  const page = await context.newPage()
  const errors = []
  const responses = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => { if (/https:\/\/(api|geocoding-api)\.open-meteo\.com\//.test(response.url())) responses.push({ url: response.url(), status: response.status(), cors: response.headers()['access-control-allow-origin'] }) })
  await page.goto('chrome://newtab/')
  await page.getByRole('button', { name: /^날씨 설정/ }).click()
  await page.getByRole('textbox', { name: '날씨 도시 검색' }).fill('서울')
  await page.getByRole('button', { name: '도시 검색', exact: true }).click()
  await page.locator('.weather-results button').filter({ hasText: '대한민국' }).first().click({ timeout: 20000 })
  await page.locator('.weather-current').filter({ hasText: /°C/ }).waitFor({ timeout: 20000 })
  const actualWeather = await page.locator('.weather-current').innerText()
  await page.screenshot({ path: resolve(output, 'live-connection.png') })
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.evaluate(() => document.fonts.ready)
  const screenshots = []
  for (const [effect, code, theme] of [['rain', 63, 'preset:quietgrove'], ['snow', 73, 'preset:moonwood'], ['fog', 45, 'preset:wooriwibee']]) {
    await page.evaluate(async ({ code, theme }) => {
      const cache = (await chrome.storage.local.get('teum:weather:current'))['teum:weather:current']
      await chrome.storage.local.set({ 'teum:weather:current': { ...cache, code, measuredAt: Date.now(), fetchedAt: Date.now() }, 'teum:activeThemeId': theme })
    }, { code, theme })
    await page.locator(`.weather-effects[data-weather="${effect}"]`).waitFor()
    await page.locator('.hero-art').evaluate(image => image.decode())
    const path = resolve(output, `${effect}-fixture.png`)
    await page.screenshot({ path })
    screenshots.push(path)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: resolve(output, 'mobile-fixture.png') })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  const report = { checkedAt: new Date().toISOString(), actualWeather, responses, errors, mobileOverflow: overflow, screenshots, note: 'Only live-connection.png is live weather; rain/snow/fog/mobile captures use explicitly injected test weather in an isolated profile.' }
  writeFileSync(resolve(output, 'report.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
  if (errors.length || overflow || responses.length < 2 || responses.some(response => response.status !== 200)) throw new Error('Weather smoke check failed')
} finally { await context.close() }
