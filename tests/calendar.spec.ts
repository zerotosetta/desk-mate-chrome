import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test.use({ timezoneId: 'Asia/Seoul' })
test.beforeEach(async ({ page, context }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
  await page.clock.install({ time: new Date('2026-12-04T03:00:00Z') })
  await page.goto('/')
  await expect(page.getByRole('button', { name: '새 일정 추가', exact: true })).toBeEnabled()
})
const dayButton = (page: Page, date: string) => page.locator(`.hero-calendar [data-date="${date}"]`)
const save = (page: Page) => page.getByRole('button', { name: '일정 저장', exact: true }).click()
const finish = (page: Page) => page.getByRole('button', { name: '완료', exact: true }).click()

test('calendar creates, edits, moves, deletes and restores schedules across tabs and reloads', async ({ page, context }) => {
  await expect(page.getByRole('region', { name: '미니 달력', exact: true })).toBeVisible()
  await expect(dayButton(page, '2026-12-05')).toHaveCSS('color', 'rgb(197, 217, 237)')
  await expect(dayButton(page, '2026-12-06')).toHaveCSS('color', 'rgb(233, 189, 195)')
  await expect(page.locator('.calendar-weekdays .calendar-saturday')).toHaveCSS('color', 'rgb(197, 217, 237)')
  await expect(page.locator('.calendar-weekdays .calendar-sunday')).toHaveCSS('color', 'rgb(233, 189, 195)')
  await dayButton(page, '2026-12-04').click()
  await page.getByRole('textbox', { name: '일정 제목', exact: true }).fill('함께하는 회의')
  await page.getByRole('checkbox', { name: '종일 일정', exact: true }).uncheck()
  await page.getByLabel('시작 시간', { exact: true }).fill('09:30')
  await page.getByLabel('종료 시간 (선택)', { exact: true }).fill('10:30')
  await page.getByRole('textbox', { name: '일정 메모 (선택)', exact: true }).fill('3층 회의실')
  await page.getByRole('button', { name: '분홍 일정 색상', exact: true }).click()
  await save(page)
  await expect(page.getByRole('button', { name: '함께하는 회의 일정 수정', exact: true })).toContainText('09:30–10:30')
  await finish(page)
  await expect(dayButton(page, '2026-12-04')).toHaveAttribute('aria-label', /일정 1개/)
  await page.reload()
  const second = await context.newPage()
  await second.goto('/')
  await expect(dayButton(second, '2026-12-04')).toHaveAttribute('aria-label', /일정 1개/)
  await dayButton(page, '2026-12-04').click()
  await page.getByRole('button', { name: '함께하는 회의 일정 수정', exact: true }).click()
  await expect(page.getByRole('textbox', { name: '일정 메모 (선택)', exact: true })).toHaveValue('3층 회의실')
  await page.getByRole('textbox', { name: '일정 제목', exact: true }).fill('옮긴 회의')
  await page.getByLabel('종료 시간 (선택)', { exact: true }).fill('08:00')
  await save(page)
  await expect(page.getByRole('alert')).toContainText('종료 시간은 시작 시간보다 늦어야')
  await page.getByLabel('종료 시간 (선택)', { exact: true }).fill('11:00')
  await page.getByLabel('일정 날짜', { exact: true }).fill('2026-12-05')
  await save(page)
  await expect(page.getByRole('button', { name: '옮긴 회의 일정 수정', exact: true })).toBeVisible()
  await expect(dayButton(second, '2026-12-04')).toHaveAttribute('aria-label', /일정 0개/)
  await expect(dayButton(second, '2026-12-05')).toHaveAttribute('aria-label', /일정 1개/)
  await dayButton(second, '2026-12-05').click()
  await second.getByRole('button', { name: '옮긴 회의 일정 삭제', exact: true }).click()
  await expect(page.getByRole('button', { name: '옮긴 회의 일정 수정', exact: true })).toHaveCount(0)
  await second.getByRole('button', { name: '삭제 취소', exact: true }).click()
  await expect(page.getByRole('button', { name: '옮긴 회의 일정 수정', exact: true })).toBeVisible()
  await second.getByRole('button', { name: '일정 추가', exact: true }).click()
  await second.getByRole('textbox', { name: '일정 제목', exact: true }).fill('하루 쉬어 가기')
  await save(second)
  await expect(page.locator('.calendar-event').first()).toContainText('종일')
  await expect(page.locator('.calendar-event').first()).toContainText('하루 쉬어 가기')
  await finish(page)
  await page.reload()
  await expect(dayButton(page, '2026-12-05')).toHaveAttribute('aria-label', /일정 2개/)
})

test('month navigation, keyboard focus and local-midnight rollover work with focus mode', async ({ page }) => {
  await page.clock.setSystemTime(new Date('2026-12-31T14:59:55Z'))
  await page.reload()
  const calendar = page.getByRole('region', { name: '미니 달력', exact: true })
  await expect(calendar.getByRole('heading')).toHaveText('2026년 12월')
  await page.clock.runFor(6000)
  await expect(calendar.getByRole('heading')).toHaveText('2027년 1월')
  await expect(dayButton(page, '2027-01-01')).toHaveAttribute('aria-current', 'date')
  await expect(dayButton(page, '2027-01-02')).toHaveCSS('color', 'rgb(197, 217, 237)')
  await expect(dayButton(page, '2027-01-03')).toHaveCSS('color', 'rgb(233, 189, 195)')
  await page.getByRole('button', { name: '이전 달', exact: true }).click()
  await expect(calendar.getByRole('heading')).toHaveText('2026년 12월')
  await dayButton(page, '2026-12-31').focus()
  await page.keyboard.press('ArrowRight')
  await expect(calendar.getByRole('heading')).toHaveText('2027년 1월')
  await expect(dayButton(page, '2027-01-01')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: '일정 관리', exact: true })).toBeVisible()
  await expect(page.getByLabel('일정 날짜', { exact: true })).toHaveValue('2027-01-01')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(dayButton(page, '2027-01-01')).toBeFocused()
  await page.getByRole('button', { name: '집중 모드', exact: true }).click()
  await expect(calendar).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(calendar).toBeVisible()
})

test('failed schedule saves keep the draft and retry without duplicate records', async ({ page }) => {
  await page.evaluate(() => {
    const state = window as typeof window & { failEventSaves: boolean }
    state.failEventSaves = true
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function(key, value) {
      if (state.failEventSaves && key.startsWith('teum:event:')) throw new DOMException('Storage full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.getByRole('button', { name: '새 일정 추가', exact: true }).click()
  await page.getByRole('textbox', { name: '일정 제목', exact: true }).fill('다시 저장할 일정')
  await save(page)
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('입력한 내용을 유지')
  await expect(page.getByRole('textbox', { name: '일정 제목', exact: true })).toHaveValue('다시 저장할 일정')
  await page.evaluate(() => { (window as typeof window & { failEventSaves: boolean }).failEventSaves = false })
  await save(page)
  await expect(page.getByRole('button', { name: '다시 저장할 일정 일정 수정', exact: true })).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('teum:event:')).length)).toBe(1)
  await finish(page)
  await page.reload()
  await expect(dayButton(page, '2026-12-04')).toHaveAttribute('aria-label', /일정 1개/)
})

test('always-visible calendar fits the artwork, themes and narrow screens without covering text or controls', async ({ page }) => {
  const checkDesktop = async () => {
    const calendar = (await page.locator('.hero-calendar').boundingBox())!
    const hero = (await page.locator('.hero').boundingBox())!
    const quote = (await page.locator('.daily-wisdom').boundingBox())!
    const footer = (await page.locator('.hero-bottom').boundingBox())!
    expect(calendar.x).toBeGreaterThanOrEqual(quote.x + quote.width)
    expect(calendar.y + calendar.height).toBeLessThanOrEqual(footer.y)
    expect(calendar.x + calendar.width).toBeLessThan(hero.x + hero.width)
  }
  await checkDesktop()
  for (const [id, name] of [['preset:wooriwibee', '위비와 푸른 아침'], ['preset:moonwood', '달빛 엘프의 숲']]) {
    await page.getByRole('button', { name: '내 공간 꾸미기', exact: true }).click()
    await page.getByRole('button', { name: '테마 세트 관리', exact: true }).click()
    await page.getByRole('button', { name: `${name} 적용`, exact: true }).click()
    await finish(page)
    await expect(page.locator('.app')).toHaveAttribute('data-theme-id', id!)
    await checkDesktop()
    await page.screenshot({ path: `artifacts/calendar-${id!.split(':')[1]}-desktop.png` })
    if (id === 'preset:wooriwibee') {
      await page.setViewportSize({ width: 821, height: 1000 })
      await checkDesktop()
      const overlay = (await page.locator('.hero-calendar').boundingBox())!
      const artwork = (await page.locator('.hero-art').boundingBox())!
      expect(overlay.y).toBeGreaterThanOrEqual(artwork.y)
      expect(overlay.y + overlay.height).toBeLessThanOrEqual(artwork.y + artwork.height)
      await page.screenshot({ path: 'artifacts/calendar-wibee-tablet.png' })
      await page.setViewportSize({ width: 360, height: 780 })
      const mini = (await page.locator('.hero-calendar').boundingBox())!
      const mobileArtwork = (await page.locator('.hero-art').boundingBox())!
      expect(mini.y).toBeGreaterThanOrEqual(mobileArtwork.y)
      expect(mini.y + mini.height).toBeLessThanOrEqual(mobileArtwork.y + mobileArtwork.height)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await page.screenshot({ path: 'artifacts/calendar-wibee-mobile.png', fullPage: true })
      await page.setViewportSize({ width: 1440, height: 1000 })
    }
  }
  await page.setViewportSize({ width: 360, height: 780 })
  const hero = (await page.locator('.hero').boundingBox())!
  const calendar = (await page.locator('.hero-calendar').boundingBox())!
  expect(calendar.y + calendar.height).toBeLessThan(hero.y + hero.height)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: 'artifacts/calendar-mobile.png' })
  await page.getByRole('button', { name: '새 일정 추가', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '일정 관리', exact: true })
  await page.getByRole('checkbox', { name: '종일 일정', exact: true }).uncheck()
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: 'artifacts/calendar-editor-mobile.png' })
})
