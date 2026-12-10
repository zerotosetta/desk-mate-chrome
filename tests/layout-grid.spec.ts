import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

async function stage(page: Page, name: string) { await page.locator('.layout-steps').getByRole('button', { name: new RegExp(name) }).click() }
async function emptyGrid(page: Page) {
  await page.getByRole('button', { name: '화면 편집', exact: true }).click()
  await page.getByRole('button', { name: '빈 화면에서 시작 배치 선택', exact: true }).click()
  await stage(page, '패널 고르기')
}
test.beforeEach(async ({ page, context }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
  await page.goto('/')
  await expect(page.getByRole('button', { name: '패널 추가', exact: true })).toBeEnabled()
})

test('drags in two dimensions, resizes, pushes collisions, undoes and saves the actual grid', async ({ page, context }) => {
  await page.getByRole('button', { name: '첫 메모 쓰기', exact: true }).click()
  await page.getByRole('textbox', { name: '메모 내용', exact: true }).fill('배치를 바꿔도 남는 생각')
  await emptyGrid(page)
  await page.getByRole('button', { name: '메모 패널 추가', exact: true }).click()
  await page.getByRole('button', { name: '오늘의 할 일 패널 추가', exact: true }).click()
  await stage(page, '격자에 배치')
  const notes = page.locator('[data-grid-panel=notes]'), tasks = page.locator('[data-grid-panel=tasks]')
  const canvas = page.getByRole('group', { name: '격자 배치 캔버스', exact: true })
  const box = (await notes.boundingBox())!, gridBox = (await canvas.boundingBox())!
  const step = (gridBox.width + 6) / 12
  await page.mouse.move(box.x + 25, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(box.x + 25 + step * 4, box.y + 20, { steps: 8 })
  await expect(page.locator('.panel-grid-ghost')).toBeVisible()
  await page.mouse.up()
  await expect(notes).toHaveCSS('grid-column', '5 / span 4')
  await expect(tasks).toHaveCSS('grid-row', '7 / span 3')
  await page.getByRole('button', { name: '되돌리기', exact: true }).click()
  await expect(notes).toHaveCSS('grid-column', '1 / span 4')
  await expect(tasks).toHaveCSS('grid-row', '1 / span 3')
  const handle = page.getByRole('button', { name: '메모 격자 패널', exact: true })
  await handle.focus(); await handle.press('ArrowRight'); await handle.press('ArrowRight')
  const resize = (await page.getByRole('button', { name: '메모 크기 조절', exact: true }).boundingBox())!
  await page.mouse.move(resize.x + 10, resize.y + 10); await page.mouse.down()
  await page.mouse.move(resize.x + 10 + step * 4, resize.y + 50, { steps: 8 }); await page.mouse.up()
  await expect(notes).toHaveCSS('grid-column', '5 / span 8')
  await expect(notes).toHaveCSS('grid-row', '1 / span 7')
  await expect(tasks).toHaveCSS('grid-row', '8 / span 3')
  await mkdir('artifacts/layout', { recursive: true })
  await page.getByRole('dialog').screenshot({ path: 'artifacts/layout/grid-desktop.png' })
  const second = await context.newPage(); await second.goto('/')
  await page.getByRole('button', { name: '배치 적용', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-column', '5 / span 8')
  await expect(page.locator('.widget-tasks')).toHaveAttribute('data-panel-row', '7')
  const appliedNotes = (await page.locator('.widget-notes').boundingBox())!, appliedTasks = (await page.locator('.widget-tasks').boundingBox())!
  expect(appliedTasks.y).toBeGreaterThanOrEqual(appliedNotes.y + appliedNotes.height + 19)
  await expect(second.locator('.widget-notes')).toHaveCSS('grid-column', '5 / span 8')
  await page.reload()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('배치를 바꿔도 남는 생각')
  await expect(page.locator('.widget-notes')).toHaveAttribute('data-panel-height', '7')
  await expect(page.locator('.widget-notes')).toHaveCSS('height', '666px')
  await page.screenshot({ path: 'artifacts/layout/applied-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 360, height: 780 })
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-row', 'auto')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('preview and cancellation never change storage; failed apply can be canceled or retried', async ({ page }) => {
  const before = await page.evaluate(() => localStorage.getItem('teum:layout'))
  await emptyGrid(page); await stage(page, '격자에 배치')
  expect(await page.evaluate(() => localStorage.getItem('teum:layout'))).toBe(before)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: '화면 편집', exact: true })).toBeFocused()
  await expect(page.locator('.widget-news')).toBeVisible()
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function(key, value) { if (key === 'teum:layout' && document.documentElement.dataset.failLayout === 'yes') throw new Error('storage unavailable'); return original.call(this, key, value) }
    document.documentElement.dataset.failLayout = 'yes'
  })
  await emptyGrid(page); await stage(page, '격자에 배치')
  await page.getByRole('button', { name: '배치 적용', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('기존 화면은 유지')
  await expect(page.locator('.dashboard')).not.toHaveClass(/placed-grid/)
  await page.getByRole('button', { name: '취소', exact: true }).click()
  expect(await page.evaluate(() => localStorage.getItem('teum:layout'))).toBe(before)
  await page.evaluate(() => { document.documentElement.dataset.failLayout = 'no' })
  await emptyGrid(page); await stage(page, '격자에 배치')
  await page.getByRole('button', { name: '배치 적용', exact: true }).click()
  await expect(page.getByRole('button', { name: '첫 패널 추가', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '첫 패널 추가', exact: true }).click()
  await page.getByRole('button', { name: '오늘의 한자 패널 추가', exact: true }).click()
  await stage(page, '격자에 배치'); await page.getByRole('button', { name: '배치 적용', exact: true }).click()
  await expect(page.locator('.hanja-panel')).toBeVisible()
})

test('warns about a newer layout from another tab and can resume either version', async ({ page, context }) => {
  await emptyGrid(page)
  await page.getByRole('button', { name: '메모 패널 추가', exact: true }).click()
  const second = await context.newPage(); await second.goto('/')
  await emptyGrid(second); await second.getByRole('button', { name: '뉴스 패널 추가', exact: true }).click()
  await stage(second, '격자에 배치'); await second.getByRole('button', { name: '배치 적용', exact: true }).click()
  await expect(page.locator('.layout-conflict')).toBeVisible()
  await stage(page, '격자에 배치')
  await expect(page.getByRole('button', { name: '배치 적용', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: '편집 중인 배치 유지', exact: true }).click()
  await page.getByRole('button', { name: '배치 적용', exact: true }).click()
  await expect(second.locator('.widget-notes')).toBeVisible()
  await expect(second.locator('.widget-news')).toBeHidden()
})

test('wizard fits mobile in every step and returns keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.getByRole('button', { name: '화면 편집', exact: true }).click()
  for (const name of ['시작 배치', '패널 고르기', '격자에 배치']) {
    await stage(page, name)
    const dialog = page.getByRole('dialog')
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (name === '패널 고르기') {
      await page.getByRole('button', { name: '좁은 화면 미리보기', exact: true }).click()
      await expect(page.getByRole('list', { name: '좁은 화면 패널 순서' }).locator('li')).toHaveCount(7)
    }
  }
  await page.getByRole('button', { name: 'Google 검색 격자 패널', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Google 검색 너비', exact: true })).toBeVisible()
  const editor = (await page.locator('.layout-editor').boundingBox())!, settings = (await page.locator('.layout-preview-area').boundingBox())!
  expect(settings.y).toBeGreaterThanOrEqual(editor.y + editor.height)
  await mkdir('artifacts/layout', { recursive: true })
  await page.getByRole('dialog').screenshot({ path: 'artifacts/layout/grid-mobile.png' })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: '화면 편집', exact: true })).toBeFocused()
})
