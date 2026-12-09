import { test, expect } from '@playwright/test'
import type { BrowserContext } from '@playwright/test'

const categories = ['종합', '정치', '경제', '사회', '세계', '테크', '과학', '생활/문화', '연예', '스포츠', '건강']
async function mockNews(context: BrowserContext) {
  await context.route('**/feeds/*', route => {
    const id = route.request().url().split('/').pop()!
    const items = [{ title: '여러 분류에 걸친 공통 소식', url: 'https://articles.example/shared', date: 'Wed, 09 Dec 2026 02:00:00 GMT' }, ...Array.from({ length: 11 }, (_, index) => ({ title: `${id} 기사 ${index + 1}`, url: `https://articles.example/${id}/${index + 1}`, date: 'Wed, 09 Dec 2026 01:00:00 GMT' }))]
    return route.fulfill({ contentType: 'application/xml', body: `<rss><channel>${items.map(item => `<item><title>${item.title}</title><link>${item.url}</link><source>테스트 매체</source><pubDate>${item.date}</pubDate></item>`).join('')}</channel></rss>` })
  })
}
test.beforeEach(async ({ context, page }) => {
  await mockNews(context)
  await page.goto('/')
  await expect(page.locator('.article-row')).toHaveCount(10)
  await expect(page.getByRole('button', { name: '뉴스 새로고침', exact: true })).toBeEnabled()
})

test('fills every category, preserves shared headlines and resets ten-item batches', async ({ page }) => {
  const navigation = page.getByRole('navigation', { name: '뉴스 분류' })
  await expect(navigation.getByRole('button')).toHaveCount(13)
  for (const category of categories) {
    await navigation.getByRole('button', { name: category, exact: true }).click()
    await expect(page.locator('.article-row')).toHaveCount(10)
    await expect(page.getByRole('link', { name: '여러 분류에 걸친 공통 소식', exact: true })).toHaveCount(1)
    for (const text of await page.locator('.article-meta').allTextContents()) expect(text).toContain(category)
  }
  await navigation.getByRole('button', { name: '정치', exact: true }).click()
  await page.getByRole('button', { name: '2개 더 읽어보기', exact: true }).click()
  await expect(page.locator('.article-row')).toHaveCount(12)
  await navigation.getByRole('button', { name: '경제', exact: true }).click()
  await expect(page.locator('.article-row')).toHaveCount(10)
  await navigation.getByRole('button', { name: '전체', exact: true }).click()
  await expect(page.getByRole('link', { name: '여러 분류에 걸친 공통 소식', exact: true })).toHaveCount(1)
})

test('upgrades the former defaults, allows opt-outs and preserves new-category bookmarks', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('teum:settings', JSON.stringify({ enabledFeeds: ['general', 'tech', 'world'] })))
  await page.reload()
  await page.getByRole('button', { name: '스포츠', exact: true }).click()
  await expect(page.locator('.article-row')).toHaveCount(10)
  await page.getByRole('button', { name: '뉴스 저장: sports 기사 1', exact: true }).click()
  await page.getByRole('button', { name: '구독 관리', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('checkbox')).toHaveCount(13)
  await page.getByRole('button', { name: '모두 해제', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: '뉴스 새로고침', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: /저장한 소식/ }).click()
  await expect(page.getByRole('link', { name: 'sports 기사 1', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '건강', exact: true }).click()
  await page.getByRole('button', { name: '건강 소식 구독', exact: true }).click()
  await expect(page.locator('.article-row')).toHaveCount(10)
  await page.reload()
  await expect(page.locator('.article-row')).toHaveCount(10)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('teum:settings')!).enabledFeeds)).toEqual(['health'])
  await page.getByRole('button', { name: '구독 관리', exact: true }).click()
  await page.getByRole('button', { name: '모두 선택', exact: true }).click()
  await expect(page.getByRole('dialog').locator('input:checked')).toHaveCount(13)
  await page.getByRole('button', { name: '완료', exact: true }).click()
})

test('keeps cached category news and scopes source failures to the selected category', async ({ context, page }) => {
  await context.route('**/feeds/politics', route => route.abort())
  await page.getByRole('button', { name: '뉴스 새로고침', exact: true }).click()
  await page.getByRole('button', { name: '정치', exact: true }).click()
  await expect(page.locator('.feed-warning')).toContainText('Google 뉴스 · 정치')
  await expect(page.locator('.article-row')).toHaveCount(10)
  await page.getByRole('button', { name: '경제', exact: true }).click()
  await expect(page.locator('.feed-warning')).toHaveCount(0)
  await expect(page.locator('.article-row')).toHaveCount(10)
})

test('loads the entire catalog without flooding slow sources with concurrent requests', async ({ context, page }) => {
  let active = 0
  let peak = 0
  let requests = 0
  await context.route('**/feeds/*', async route => {
    active++
    requests++
    peak = Math.max(peak, active)
    await new Promise(resolve => setTimeout(resolve, 150))
    active--
    await route.fallback()
  })
  await page.getByRole('button', { name: '뉴스 새로고침', exact: true }).click()
  await expect.poll(() => requests).toBe(13)
  await expect(page.getByRole('button', { name: '뉴스 새로고침', exact: true })).toBeEnabled()
  expect(peak).toBeLessThanOrEqual(3)
  await page.getByRole('button', { name: '건강', exact: true }).click()
  await expect(page.locator('.article-row')).toHaveCount(10)
})

test('keeps categories in one row and scrolls keyboard focus into view in either readability mode', async ({ page }) => {
  for (const clearPanels of [false, true]) {
    await page.evaluate(mode => localStorage.setItem('teum:settings', JSON.stringify({ clearPanels: mode, panelTextAdjustments: { title: 6, body: 6, caption: 6 } })), clearPanels)
    await page.reload()
    await expect(page.locator('.article-row')).toHaveCount(10)
    for (const width of [1440, 820, 360]) {
      await page.setViewportSize({ width, height: 1000 })
      const navigation = page.getByRole('navigation', { name: '뉴스 분류' })
      for (const category of categories) await expect(navigation.getByRole('button', { name: category, exact: true })).toBeVisible()
      const centers = await navigation.getByRole('button').evaluateAll(buttons => buttons.map(button => { const rect = button.getBoundingClientRect(); return rect.y + rect.height / 2 }))
      expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1)
      await navigation.getByRole('button', { name: '전체', exact: true }).focus()
      for (let index = 0; index < 12; index++) await page.keyboard.press('Tab')
      const saved = navigation.getByRole('button', { name: /저장한 소식/ })
      await expect(saved).toBeFocused()
      await expect(saved).toBeInViewport({ ratio: 0.99 })
      if (width === 360) expect(await navigation.evaluate(e => e.scrollLeft)).toBeGreaterThan(0)
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Enter')
      await expect(navigation.getByRole('button', { name: '건강', exact: true })).toHaveAttribute('aria-pressed', 'true')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
  }
})
