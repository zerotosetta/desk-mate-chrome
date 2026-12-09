import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const extension = resolve('dist')
mkdirSync('artifacts', { recursive: true })
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium', headless: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul',
  viewport: { width: 1440, height: 1000 },
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
})
try {
  const page = await context.newPage()
  const errors = []
  const rssHttpErrors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (/^https:\/\/(news\.google\.com|feeds\.feedburner\.com|feeds\.bbci\.co\.uk)\//.test(response.url()) && response.status() >= 400) rssHttpErrors.push({ status: response.status(), url: response.url() })
  })
  await page.goto('chrome://newtab/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.waitForFunction(() => {
    const button = document.querySelector('[aria-label="뉴스 새로고침"]')
    return button && !button.disabled && document.querySelector('.article-row, .feed-warning')
  }, undefined, { timeout: 25000 })
  const categoryLabels = (await page.locator('.news-filters button').allTextContents()).slice(1, -1)
  const categories = {}
  for (const label of categoryLabels) {
    await page.getByRole('navigation', { name: '뉴스 분류' }).getByRole('button', { name: label, exact: true }).click()
    categories[label] = await page.locator('.article-row').count()
  }
  await page.getByRole('button', { name: '전체', exact: true }).click()
  await page.locator('.news-panel').screenshot({ path: 'artifacts/news-categories-desktop.png' })
  await page.screenshot({ path: 'artifacts/desktop.png', fullPage: true })
  await page.getByRole('button', { name: 'Google 앱', exact: true }).click()
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.google-app-grid img')).every(image => image.complete && image.naturalWidth > 0))
  const googleApps = await page.locator('.google-app-link').count()
  await page.screenshot({ path: 'artifacts/google-apps.png' })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
  await page.screenshot({ path: 'artifacts/google-account.png' })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '구독 관리', exact: true }).click()
  const sourceIds = await page.getByRole('dialog').locator('input[data-feed-id]').evaluateAll(inputs => inputs.map(input => input.dataset.feedId))
  await page.getByRole('button', { name: '완료', exact: true }).click()
  const sources = await page.evaluate(async ids => {
    const data = await chrome.storage.local.get(null)
    return Object.fromEntries(ids.map(id => [id, data[`teum:cache:${id}`]?.articles?.length ?? 0]))
  }, sourceIds)
  const warnings = await page.locator('.feed-warning').allTextContents()
  await page.getByRole('button', { name: '내 공간 꾸미기' }).click()
  await page.screenshot({ path: 'artifacts/customize.png', fullPage: true })
  await page.getByRole('button', { name: '완료' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.news-panel h2').click()
  await page.locator('.news-panel').screenshot({ path: 'artifacts/news-categories-mobile.png' })
  await page.screenshot({ path: 'artifacts/mobile.png', fullPage: true })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  const policyOpened = context.waitForEvent('page')
  await page.getByRole('link', { name: '개인정보처리방침', exact: true }).click()
  const policy = await policyOpened
  await policy.setViewportSize({ width: 390, height: 844 })
  await policy.getByRole('heading', { level: 1, name: '개인정보처리방침' }).waitFor()
  const privacy = await policy.evaluate(() => ({ packaged: location.protocol === 'chrome-extension:', overflow: document.documentElement.scrollWidth > innerWidth }))
  await policy.screenshot({ path: 'artifacts/privacy-mobile.png', fullPage: true })
  const report = { sources, categories, warnings, rssHttpErrors, googleApps, runtimeErrors: errors, mobileOverflow: overflow, privacy }
  writeFileSync('artifacts/smoke-report.json', JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
  if (errors.length || overflow || warnings.length || !sourceIds.length || Object.values(sources).some(count => count === 0) || Object.values(categories).some(count => count === 0 || count > 10) || !privacy.packaged || privacy.overflow) process.exitCode = 1
} finally { await context.close() }
