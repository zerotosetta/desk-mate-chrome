import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const panels = [
  { id: 'news', card: '.news-card', scroll: '.news-content', controls: '.news-filters, .news-personal-bar, .news-footer' },
  { id: 'notes', card: '.note-paper', scroll: '.note-body', controls: '.note-title, .note-toolbar' },
  { id: 'tasks', card: '.todo-card', scroll: '.todo-list', controls: '.todo-add, .completed-toggle' },
  { id: 'shortcuts', card: '.shortcuts-card', scroll: '.shortcuts-content', controls: '.folder-tabs' },
  { id: 'dday', card: '.dday-card', scroll: '.dday-list', controls: '.section-heading' },
  { id: 'hanja', card: '.hanja-card', scroll: '.hanja-content', controls: '.hanja-card-top, .hanja-footer' },
]

test.beforeEach(async ({ context, page }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: `<rss><channel>${Array.from({ length: 20 }, (_, i) => `<item><title>긴 내용을 담은 뉴스 ${i + 1} — 고정 패널에서도 마지막 기사까지 읽을 수 있어요</title><link>https://example.com/article/${i}</link><source>테스트 매체</source><pubDate>Thu, 10 Dec 2026 01:00:00 GMT</pubDate></item>`).join('')}</channel></rss>` }))
  await context.route('https://example.com/**', route => route.abort())
  await page.addInitScript(() => {
    if (localStorage.getItem('teum:layout')) return
    const ids = ['news', 'notes', 'tasks', 'shortcuts', 'dday', 'hanja']
    localStorage.setItem('teum:layout', JSON.stringify([
      { id: 'search', visible: true, width: 12, heightMode: 'fixed', placement: { column: 0, row: 0, height: 1 } },
      ...ids.map((id, index) => ({ id, visible: true, width: 4, heightMode: 'fixed', placement: { column: index % 3 * 4, row: 1 + Math.floor(index / 3) * 5, height: id === 'hanja' ? 4 : 5 } })),
    ]))
    localStorage.setItem('teum:note:long', JSON.stringify({ id: 'long', title: '끝까지 읽을 수 있는 긴 메모', body: '기록한 내용이 패널 밖으로 넘치지 않고 본문에서 스크롤돼요.\n'.repeat(120), color: 'sage', pinned: false, updatedAt: Date.now() }))
    for (let i = 0; i < 30; i++) {
      localStorage.setItem(`teum:todo:t${i}`, JSON.stringify({ id: `t${i}`, text: `할 일 ${i + 1} — 내용이 늘어나도 입력창은 제자리에`, pinned: false, createdAt: i, completedAt: i > 26 ? 1 : null }))
      localStorage.setItem(`teum:shortcut:s${i}`, JSON.stringify({ id: `s${i}`, title: `바로가기 ${i + 1}`, url: `https://example.com/${i}`, folderId: null, position: i }))
      localStorage.setItem(`teum:event:e${i}`, JSON.stringify({ id: `e${i}`, title: `기억할 일정 ${i + 1}`, date: `2027-01-${String(i + 1).padStart(2, '0')}`, startTime: null, endTime: null, description: '', color: 'blue', updatedAt: 1, showDDay: true, comment: '일정에 남긴 자세한 코멘트도 확인할 수 있어요.' }))
    }
    for (let i = 0; i < 12; i++) localStorage.setItem(`teum:folder:f${i}`, JSON.stringify({ id: `f${i}`, name: `자료 모음 ${i + 1}`, position: i }))
  })
  await page.goto('/')
  await expect(page.locator('.article-link')).toHaveCount(10)
})

async function scrollMetrics(locator: Locator) {
  return locator.evaluate(el => ({ height: el.clientHeight, content: el.scrollHeight, top: el.scrollTop, width: el.clientWidth, scrollWidth: el.scrollWidth }))
}
async function contained(page: Page) {
  for (const { id, card } of panels) {
    const widget = page.locator(`.widget-${id}`)
    const outer = (await widget.boundingBox())!, inner = (await widget.locator(card).boundingBox())!
    expect(inner.y, `${id} card top`).toBeGreaterThanOrEqual(outer.y)
    expect(inner.y + inner.height, `${id} card bottom`).toBeLessThanOrEqual(outer.y + outer.height + 1)
    expect(inner.x + inner.width, `${id} card width`).toBeLessThanOrEqual(outer.x + outer.width + 1)
    const section = await scrollMetrics(widget.locator('.direct-panel-content > section'))
    expect(section.content, `${id} section should not scroll at a normal height`).toBeLessThanOrEqual(section.height + 1)
    expect(section.scrollWidth, `${id} horizontal overflow`).toBeLessThanOrEqual(section.width + 1)
  }
}

test('fixed panels contain their cards and scroll only the overflowing bodies, leaving controls in place', async ({ page }) => {
  await contained(page)
  for (const { id, scroll, controls, card } of panels) {
    const widget = page.locator(`.widget-${id}`), body = widget.locator(scroll)
    await body.scrollIntoViewIfNeeded()
    const before = await scrollMetrics(body)
    expect(before.content, `${id} has overflowing body content`).toBeGreaterThan(before.height + 10)
    const controlPositions = await widget.locator(controls).evaluateAll(elements => elements.map(el => el.getBoundingClientRect().y))
    await body.hover(); await page.mouse.wheel(0, 240)
    await expect.poll(async () => (await scrollMetrics(body)).top, { message: `${id} wheel scrolls its body` }).toBeGreaterThan(0)
    expect(await widget.locator(controls).evaluateAll(elements => elements.map(el => el.getBoundingClientRect().y))).toEqual(controlPositions)
    const box = await scrollMetrics(widget.locator(card))
    expect(box.content, `${id} card does not need a second scrollbar`).toBeLessThanOrEqual(box.height + 1)
  }
  const news = page.getByRole('region', { name: '뉴스 목록', exact: true })
  await news.focus(); await page.keyboard.press('End')
  await expect.poll(async () => { const box = await scrollMetrics(news); return box.content - box.height - box.top }).toBeLessThan(2)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.locator('.widget-news .section-heading').hover(); await page.mouse.wheel(0, 220)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  await mkdir('artifacts/fixed-panel-scroll', { recursive: true })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: 'artifacts/fixed-panel-scroll/desktop.png', fullPage: true })
})

test('fixed cards stay bounded on narrow screens and when switching back to automatic height', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await contained(page)
  const body = page.getByRole('textbox', { name: '메모 내용', exact: true })
  const text = await body.inputValue()
  await page.getByRole('combobox', { name: '메모 높이 방식', exact: true }).selectOption('auto')
  await expect(page.locator('.widget-notes')).toHaveAttribute('data-height-mode', 'auto')
  await expect.poll(async () => (await page.locator('.widget-notes').boundingBox())!.height).toBeGreaterThan(1500)
  await expect.poll(async () => { const box = await scrollMetrics(body); return box.content - box.height }).toBeLessThan(2)
  await page.getByRole('combobox', { name: '메모 높이 방식', exact: true }).selectOption('fixed')
  await expect(page.locator('.widget-notes')).toHaveAttribute('data-height-mode', 'fixed')
  await contained(page)
  await expect(body).toHaveValue(text)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await mkdir('artifacts/fixed-panel-scroll', { recursive: true })
  await page.screenshot({ path: 'artifacts/fixed-panel-scroll/mobile.png', fullPage: true })
})

test('empty and error states can scroll without growing a fixed card', async ({ page, context }) => {
  await expect(page.getByRole('button', { name: '뉴스 새로고침', exact: true })).toBeEnabled()
  await context.unroute('**/feeds/*')
  await context.route('**/feeds/*', route => route.abort())
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) if (/^teum:(note:|todo:|shortcut:|event:|cache:)/.test(key)) localStorage.removeItem(key)
  })
  await page.reload()
  await expect(page.locator('.news-empty')).toBeVisible()
  await contained(page)
  await page.getByRole('button', { name: '첫 메모 쓰기', exact: true }).click()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toBeVisible()
  await contained(page)
})

test('very short panels keep their controls reachable through contained fallback scrolling', async ({ page }) => {
  const resize = page.getByRole('button', { name: '메모 패널 크기 조절', exact: true })
  for (let i = 0; i < 4; i++) {
    await resize.press('ArrowUp')
    await expect(page.locator('.direct-panel-grid')).toHaveAttribute('aria-busy', 'false')
  }
  const widget = page.locator('.widget-notes')
  await expect(widget).toHaveCSS('height', '78px')
  await expect(widget.locator('.direct-panel-content')).toHaveCSS('overflow', 'hidden')
  const section = await scrollMetrics(widget.locator('.notes-panel'))
  expect(section.content).toBeGreaterThan(section.height)
  const pin = page.getByRole('button', { name: '메모 고정', exact: true })
  await pin.click()
  await expect(page.getByRole('button', { name: '메모 고정 해제', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(widget).toHaveCSS('height', '78px')
  await page.getByRole('combobox', { name: '메모 높이 방식', exact: true }).selectOption('auto')
  await expect.poll(async () => (await widget.boundingBox())!.height).toBeGreaterThan(1500)
})
