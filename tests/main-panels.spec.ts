import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

async function seed(page: Page) {
  await page.addInitScript(() => {
    if (localStorage.getItem('teum:layout')) return
    const ids = ['notes', 'tasks', 'hanja', 'search', 'shortcuts', 'news', 'dday']
    localStorage.setItem('teum:layout', JSON.stringify(ids.map(id => ({ id, visible: ['notes', 'tasks', 'hanja'].includes(id), width: 4, heightMode: 'auto', placement: { column: id === 'tasks' ? 4 : 0, row: id === 'hanja' ? 6 : 0, height: id === 'notes' ? 6 : 3 } }))))
  })
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('teum:layout')!) as { id: string; heightMode: string; placement: { column: number; row: number; height: number }; width: number }[])
const pageErrors = new WeakMap<Page, string[]>()
async function idle(page: Page) { await expect(page.locator('.direct-panel-grid')).toHaveAttribute('aria-busy', 'false') }
async function drag(page: Page, label: string, dx: number, dy: number, finish = true) {
  const handle = page.getByRole('button', { name: label, exact: true })
  await handle.scrollIntoViewIfNeeded()
  const box = (await handle.boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 8 })
  if (finish) { await page.mouse.up(); await idle(page) }
}

test.beforeEach(async ({ page, context }) => {
  const errors: string[] = []; pageErrors.set(page, errors); page.on('pageerror', error => errors.push(error.message))
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
  await seed(page); await page.goto('/')
  await expect(page.getByRole('button', { name: '메모 패널 이동', exact: true })).toBeEnabled()
})
test.afterEach(async ({ page }) => { expect(pageErrors.get(page)).toEqual([]) })

test('moves and resizes directly, persists across reload and tabs, and can undo', async ({ page, context }) => {
  await page.getByRole('button', { name: '첫 메모 쓰기', exact: true }).click()
  await page.getByRole('textbox', { name: '메모 내용', exact: true }).fill('메인 화면에서 편집 중인 메모')
  const second = await context.newPage(); await second.goto('/')
  const board = (await page.locator('.direct-panel-grid').boundingBox())!, step = (board.width + 20) / 12
  await drag(page, '메모 패널 이동', step * 4, 98)
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-column', '5 / span 4')
  await expect(page.locator('.widget-notes')).toHaveAttribute('data-panel-row', '1')
  await expect(second.locator('.widget-notes')).toHaveCSS('grid-column', '5 / span 4')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.widget-notes')).toHaveAttribute('data-height-mode', 'auto')
  await page.getByRole('button', { name: '배치 되돌리기', exact: true }).click(); await idle(page)
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-column', '1 / span 4')
  await drag(page, '메모 패널 크기 조절', step * 2, 98)
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-column', '1 / span 6')
  await expect(page.locator('.widget-notes')).toHaveAttribute('data-height-mode', 'fixed')
  const layout = await stored(page)
  const note = layout.find(item => item.id === 'notes')!
  const expectedHeight = note.placement.height * 98 - 20
  await expect(page.locator('.widget-notes')).toHaveCSS('height', `${expectedHeight}px`)
  const content = (await page.locator('.widget-notes .direct-panel-content').boundingBox())!, section = (await page.locator('.widget-notes .notes-panel').boundingBox())!
  expect(section.height).toBeGreaterThanOrEqual(content.height - 1)
  await page.reload()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('메인 화면에서 편집 중인 메모')
  await expect(page.locator('.widget-notes')).toHaveCSS('height', `${expectedHeight}px`)
  expect(await stored(page)).toEqual(layout)
  await mkdir('artifacts/main-panels', { recursive: true })
  await page.screenshot({ path: 'artifacts/main-panels/desktop.png', fullPage: true })
})

test('auto content grows and shrinks with its successors; fixed panels scroll at the same height', async ({ page }) => {
  await page.getByRole('button', { name: '첫 메모 쓰기', exact: true }).click()
  const body = page.getByRole('textbox', { name: '메모 내용', exact: true })
  await body.fill('짧은 메모')
  const notes = page.locator('.widget-notes'), hanja = page.locator('.widget-hanja')
  await expect.poll(async () => (await notes.boundingBox())!.height).toBeLessThan(700)
  const initial = (await notes.boundingBox())!.height
  await body.fill(Array.from({ length: 45 }, (_, i) => `${i + 1}. 매일 떠오르는 생각을 자유롭게 적어봅니다.`).join('\n'))
  await expect.poll(async () => (await notes.boundingBox())!.height).toBeGreaterThan(initial + 600)
  let n = (await notes.boundingBox())!, h = (await hanja.boundingBox())!
  expect(h.y).toBeGreaterThanOrEqual(n.y + n.height + 19)
  await body.fill('다시 짧게')
  await expect.poll(async () => Math.abs((await notes.boundingBox())!.height - initial)).toBeLessThan(2)
  n = (await notes.boundingBox())!; h = (await hanja.boundingBox())!
  expect(h.y - n.y - n.height).toBeLessThan(22)
  await page.getByRole('combobox', { name: '메모 높이 방식', exact: true }).selectOption('fixed'); await idle(page)
  const fixed = (await notes.boundingBox())!.height
  await body.fill('내용이 많아도 고정 높이\n'.repeat(65))
  expect((await notes.boundingBox())!.height).toBe(fixed)
  await expect(body).toHaveCSS('overflow-y', 'auto')
  await expect(notes.locator('.direct-panel-content')).toHaveCSS('overflow-y', 'hidden')
  await page.getByRole('combobox', { name: '메모 높이 방식', exact: true }).selectOption('auto'); await idle(page)
  await expect.poll(async () => (await notes.boundingBox())!.height).toBeGreaterThan(fixed + 800)
  await page.reload()
  await expect(page.getByRole('combobox', { name: '메모 높이 방식', exact: true })).toHaveValue('auto')
  await expect.poll(async () => (await notes.boundingBox())!.height).toBeGreaterThan(fixed + 800)
})

test('cancels gestures and does not overwrite a layout changed in another tab', async ({ page, context }) => {
  const initial = await stored(page)
  await drag(page, '메모 패널 이동', 160, 50, false)
  await expect(page.locator('.direct-panel-ghost')).toBeVisible()
  await page.keyboard.press('Escape'); await page.mouse.up()
  expect(await stored(page)).toEqual(initial)
  await expect(page.locator('.direct-panel-ghost')).toHaveCount(0)
  await drag(page, '메모 패널 이동', 160, 50, false)
  await page.getByRole('button', { name: '메모 패널 이동', exact: true }).dispatchEvent('pointercancel')
  await page.mouse.up()
  expect(await stored(page)).toEqual(initial)
  const second = await context.newPage(); await second.goto('/')
  await drag(page, '메모 패널 이동', 160, 50, false)
  await second.getByRole('button', { name: '오늘의 할 일 패널 이동', exact: true }).press('ArrowDown'); await idle(second)
  await expect(page.locator('.widget-tasks')).toHaveAttribute('data-panel-row', '1')
  const changed = await stored(second)
  await page.mouse.up()
  expect(await stored(page)).toEqual(changed)
  await expect(page.locator('.direct-panel-feedback')).toContainText('최신 배치에서 다시')
})

test('keeps the original on save failure and retries the requested layout', async ({ page }) => {
  const initial = await stored(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function(key, value) { if (key === 'teum:layout' && document.documentElement.dataset.failLayout === 'yes') throw new Error('storage unavailable'); return original.call(this, key, value) }
    document.documentElement.dataset.failLayout = 'yes'
  })
  await page.getByRole('button', { name: '메모 패널 이동', exact: true }).press('ArrowRight')
  await expect(page.locator('.direct-panel-feedback')).toContainText('기존 배치는 유지')
  expect(await stored(page)).toEqual(initial)
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-column', '1 / span 4')
  await page.evaluate(() => { delete document.documentElement.dataset.failLayout })
  await page.getByRole('button', { name: '배치 저장 다시 시도', exact: true }).click(); await idle(page)
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-column', '3 / span 4')
})

test('keyboard keeps focus across saves and the wizard shares height settings', async ({ page }) => {
  const handle = page.getByRole('button', { name: '메모 패널 이동', exact: true })
  await handle.focus()
  await page.keyboard.press('ArrowRight'); await idle(page)
  await expect(handle).toBeFocused()
  await page.keyboard.press('ArrowRight'); await idle(page)
  await expect(handle).toBeFocused()
  await expect(page.locator('.widget-notes')).toHaveCSS('grid-column', '5 / span 4')
  await page.getByRole('combobox', { name: '메모 높이 방식', exact: true }).selectOption('fixed'); await idle(page)
  await page.getByRole('button', { name: '화면 편집', exact: true }).click()
  await page.locator('.layout-steps').getByRole('button', { name: /격자에 배치/ }).click()
  await page.getByRole('button', { name: '메모 격자 패널', exact: true }).click()
  const mode = page.getByRole('dialog').getByRole('combobox', { name: '메모 높이 방식', exact: true })
  await expect(mode).toHaveValue('fixed')
  await mode.selectOption('auto')
  await page.getByRole('button', { name: '배치 적용', exact: true }).click()
  await expect(page.locator('.widget-notes')).toHaveAttribute('data-height-mode', 'auto')
})

test('touch reorders narrow screens without moving desktop coordinates; resizing fixes height', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const initial = await stored(page)
  const tasks = page.getByRole('button', { name: '오늘의 할 일 패널 이동', exact: true })
  await tasks.scrollIntoViewIfNeeded()
  const handle = (await tasks.boundingBox())!, x = handle.x + 20, y = handle.y + 15
  const note = (await page.locator('.widget-notes').boundingBox())!, destination = Math.max(60, note.y + note.height / 2 - 40)
  const session = await context.newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let i = 1; i <= 6; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (destination - y) * i / 6 }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await idle(page)
  await expect(page.locator('.direct-panel-grid > .widget').first()).toHaveAttribute('data-widget', 'tasks')
  const changed = await stored(page)
  for (const item of initial) expect(changed.find(updated => updated.id === item.id)!.placement).toEqual(item.placement)
  expect(changed.filter(item => !initial.some(old => old.id === item.id)).map(item => item.id)).toEqual(['goals', 'timetable'])
  await page.reload()
  await expect(page.locator('.direct-panel-grid > .widget').first()).toHaveAttribute('data-widget', 'tasks')
  await page.getByRole('button', { name: '오늘의 할 일 패널 크기 조절', exact: true }).press('ArrowDown'); await idle(page)
  await expect(page.locator('.widget-tasks')).toHaveAttribute('data-height-mode', 'fixed')
  const resize = page.getByRole('button', { name: '오늘의 할 일 패널 크기 조절', exact: true })
  await resize.scrollIntoViewIfNeeded()
  const resizer = (await resize.boundingBox())!, sx = resizer.x + 12, sy = resizer.y + 12
  const oldHeight = Number(await page.locator('.widget-tasks').getAttribute('data-panel-height'))
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] })
  for (let i = 1; i <= 5; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx, y: sy - 98 * i / 5 }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await idle(page)
  await expect(page.locator('.widget-tasks')).toHaveAttribute('data-panel-height', String(oldHeight - 1))
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await mkdir('artifacts/main-panels', { recursive: true })
  await page.screenshot({ path: 'artifacts/main-panels/mobile.png', fullPage: true })
})
