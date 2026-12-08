import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

async function openControls(page: Page) {
  await page.getByRole('button', { name: '내 공간 꾸미기', exact: true }).click()
  await page.getByRole('slider', { name: '제목 크기', exact: true }).scrollIntoViewIfNeeded()
}
async function setSize(page: Page, name: string, value: number) {
  const slider = page.getByRole('slider', { name, exact: true })
  await slider.focus()
  await slider.press('Home')
  for (let step = -2; step < value; step++) await slider.press('ArrowRight')
  await expect(slider).toHaveValue(String(value))
}
async function textSizes(page: Page) {
  return page.evaluate(() => Object.fromEntries([
    ['title', '.news-panel h2'], ['headline', '.article-link'], ['noteTitle', '.note-title'],
    ['body', '.note-body'], ['todo', '.todo-text'], ['shortcut', '.shortcut-link'],
    ['caption', '.article-meta'], ['date', '.dday-copy time'], ['button', '.news-personal-bar .text-button'],
    ['hero', '.hero h1'], ['calendar', '.calendar-weekdays'],
  ].flatMap(([key, selector]) => { const element = document.querySelector(selector); return element ? [[key, parseFloat(getComputedStyle(element).fontSize)]] : [] })))
}

test.beforeEach(async ({ context, page }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel><item><title>매일 쓰는 메모와 새로운 소식을 편안하게 읽는 방법</title><link>https://example.com/article</link><source>테스트 매체</source><pubDate>Tue, 08 Dec 2026 01:00:00 GMT</pubDate></item></channel></rss>' }))
  await page.addInitScript(() => {
    if (localStorage.getItem('teum:settings')) return
    const data = {
      'teum:settings': { clearPanels: true },
      'teum:note:sample': { id: 'sample', title: '오늘의 작은 계획', body: '기억하고 싶은 생각을 천천히 적어 보세요.', color: 'butter', pinned: false, updatedAt: 1 },
      'teum:todo:sample': { id: 'sample', text: '읽고 싶은 기사 저장하기', pinned: false, createdAt: 1, completedAt: null },
      'teum:shortcut:sample': { id: 'sample', title: '자주 찾는 사이트', url: 'https://example.com/', folderId: null, position: 0 },
      'teum:event:sample': { id: 'sample', title: '친구와 만나기로 한 날', date: '2026-12-25', startTime: null, endTime: null, description: '', color: 'blue', updatedAt: 1, showDDay: true },
    }
    for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value))
  })
  await page.goto('/')
  await expect(page.locator('.article-link').first()).toBeVisible()
})

test('adjusts the three text categories independently with keyboard controls', async ({ page }) => {
  const initial = await textSizes(page)
  await openControls(page)
  await expect(page.getByRole('slider', { name: '제목 크기', exact: true })).toHaveValue('1')
  await setSize(page, '제목 크기', 4)
  let changed = await textSizes(page)
  for (const key of ['title', 'headline', 'noteTitle']) expect(changed[key]).toBe(initial[key]! + 3)
  for (const key of ['body', 'todo', 'shortcut', 'caption', 'date', 'button', 'hero']) expect(changed[key]).toBe(initial[key])
  await setSize(page, '본문 크기', -1)
  changed = await textSizes(page)
  for (const key of ['body', 'todo', 'shortcut']) expect(changed[key]).toBe(initial[key]! - 2)
  await setSize(page, '보조 정보 크기', 3)
  changed = await textSizes(page)
  for (const key of ['caption', 'date', 'button']) expect(changed[key]).toBe(initial[key]! + 2)
  expect(changed.title).toBe(initial.title! + 3)
  expect(changed.body).toBe(initial.body! - 2)
  expect(changed.hero).toBe(initial.hero)
  await expect(page.getByRole('group', { name: '글자 크기 미리보기' }).locator('strong')).toHaveCSS('font-size', '22px')
  await expect(page.getByRole('slider', { name: '보조 정보 크기', exact: true })).toHaveAttribute('aria-valuetext', '원래 크기에서 +3px')
})

test('persists sizes across reloads and tabs, retains them when disabled, and resets them', async ({ page, context }) => {
  await openControls(page)
  await setSize(page, '제목 크기', 5)
  await setSize(page, '본문 크기', 2)
  await setSize(page, '보조 정보 크기', 0)
  await page.getByRole('button', { name: '완료', exact: true }).click()
  const configured = await textSizes(page)
  await page.reload()
  await expect.poll(async () => (await textSizes(page)).body).toBe(configured.body)
  const second = await context.newPage()
  await second.goto('/')
  await expect.poll(async () => (await textSizes(second)).body).toBe(configured.body)
  await openControls(second)
  await second.getByRole('checkbox', { name: /선명한 패널/ }).uncheck()
  await expect(second.getByRole('slider', { name: '제목 크기', exact: true })).toBeDisabled()
  await expect(second.getByRole('slider', { name: '제목 크기', exact: true })).toHaveValue('5')
  await expect.poll(async () => (await textSizes(page)).title).toBe(configured.title! - 5)
  await second.getByRole('checkbox', { name: /선명한 패널/ }).check()
  await expect.poll(async () => (await textSizes(page)).title).toBe(configured.title)
  await second.getByRole('button', { name: '글자 크기 기본값 복원', exact: true }).click()
  for (const name of ['제목 크기', '본문 크기', '보조 정보 크기']) await expect(second.getByRole('slider', { name, exact: true })).toHaveValue('1')
  await expect.poll(async () => (await textSizes(page)).title).toBe(configured.title! - 4)
  await expect.poll(async () => (await textSizes(page)).body).toBe(configured.body! - 1)
  await expect.poll(async () => (await textSizes(page)).caption).toBe(configured.caption! + 1)
  await second.close()
})

test('keeps cards within the grid at the size limits on narrow and wide screens', async ({ page }) => {
  await openControls(page)
  for (const value of [-2, 6]) {
    for (const name of ['제목 크기', '본문 크기', '보조 정보 크기']) await setSize(page, name, value)
    await page.getByRole('button', { name: '완료', exact: true }).click()
    for (const width of [1440, 1100, 820, 500, 360]) {
      await page.setViewportSize({ width, height: 1000 })
      const overflow = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth > innerWidth,
        panels: [...document.querySelectorAll('.section-heading,.personal-card,.news-card,.note-paper,.news-filters,.news-footer')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className),
      }))
      expect(overflow, `adjustment ${value}, viewport ${width}`).toEqual({ page: false, panels: [] })
    }
    await openControls(page)
    expect(await page.locator('.dialog').evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true)
  }
})
