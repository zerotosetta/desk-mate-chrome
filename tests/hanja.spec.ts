import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

test.use({ timezoneId: 'Asia/Seoul' })
test.beforeEach(async ({ context }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
})

test('hanja agrees across tabs/reloads, rolls at local midnight offline and resumes after sleep', async ({ page, context }) => {
  await page.clock.install({ time: new Date('2026-12-04T14:59:55Z') })
  await page.goto('/')
  const card = page.getByRole('region', { name: /오늘의 한자/ })
  await expect(card).toHaveAttribute('data-hanja', '學')
  await expect(card.locator('.hanja-reading')).toHaveText('배울 학')
  await expect(card.getByRole('link', { name: '학문, 한국어기초사전에서 보기' })).toHaveAttribute('href', 'https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo=84269')
  await page.reload()
  await expect(card).toHaveAttribute('data-hanja', '學')
  const second = await context.newPage()
  await second.goto('/')
  await expect(second.locator('.hanja-panel')).toHaveAttribute('data-hanja', '學')
  await context.setOffline(true)
  await page.clock.runFor(6000)
  await expect(card).toHaveAttribute('data-hanja', '問')
  await expect(card.locator('time')).toHaveAttribute('datetime', '2026-12-05')
  await expect(second.locator('.hanja-panel')).toHaveAttribute('data-hanja', '問')
  await page.clock.setSystemTime(new Date('2027-01-01T03:00:00Z'))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(card).toHaveAttribute('data-hanja', '時')
  await page.clock.setSystemTime(new Date('2027-01-02T03:00:00Z'))
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(card).toHaveAttribute('data-hanja', '間')
})

test('adds a right-side card to old layouts, preserves notes and supports editing, themes and mobile', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-04T03:00:00Z') })
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('teum:layout', JSON.stringify([
      { id: 'search', visible: true, width: 12 }, { id: 'shortcuts', visible: true, width: 8 },
      { id: 'tasks', visible: true, width: 4 }, { id: 'news', visible: true, width: 8 }, { id: 'notes', visible: true, width: 4 },
    ]))
    localStorage.setItem('teum:note:keep', JSON.stringify({ id: 'keep', title: '기존 메모', body: '이 메모는 그대로 남아요.', color: 'sage', pinned: false, updatedAt: Date.now() }))
  })
  await page.reload()
  const card = page.locator('.hanja-panel')
  await expect(card).toBeVisible()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('이 메모는 그대로 남아요.')
  const hanjaBounds = (await card.boundingBox())!
  const newsBounds = (await page.locator('.widget-news').boundingBox())!
  const notesBounds = (await page.locator('.widget-notes').boundingBox())!
  expect(hanjaBounds.x).toBeGreaterThan(newsBounds.x + newsBounds.width)
  const ddayBounds = (await page.locator('.dday-panel').boundingBox())!
  expect(Math.abs(ddayBounds.y - newsBounds.y)).toBeLessThan(2)
  expect(hanjaBounds.y).toBeGreaterThan(ddayBounds.y + ddayBounds.height)
  expect(notesBounds.y).toBeGreaterThan(hanjaBounds.y + hanjaBounds.height)
  expect(Math.abs(notesBounds.x - hanjaBounds.x)).toBeLessThan(2)
  await mkdir('artifacts', { recursive: true })
  await page.screenshot({ path: 'artifacts/hanja-desktop.png', fullPage: true })
  await page.getByRole('button', { name: '화면 편집', exact: true }).click()
  await page.getByRole('checkbox', { name: '오늘의 한자 표시', exact: true }).uncheck()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await expect(card).toBeHidden()
  await page.reload()
  await expect(card).toBeHidden()
  await page.getByRole('button', { name: '화면 편집', exact: true }).click()
  await page.getByRole('checkbox', { name: '오늘의 한자 표시', exact: true }).check()
  await page.getByRole('combobox', { name: '오늘의 한자 너비', exact: true }).selectOption('6')
  await page.locator('.layout-option[data-widget=hanja]').dragTo(page.locator('.layout-option[data-widget=search]'))
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await expect(page.locator('.widget').first()).toHaveAttribute('data-widget', 'hanja')
  await expect(page.locator('.widget-hanja')).toHaveCSS('grid-column', 'span 6')
  await page.getByRole('button', { name: '화면 편집', exact: true }).click()
  await page.getByRole('button', { name: '기본 화면 구성으로 복원', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.getByRole('button', { name: '내 공간 꾸미기', exact: true }).click()
  await page.getByRole('button', { name: '테마 세트 관리', exact: true }).click()
  await page.getByRole('button', { name: '달빛 엘프의 숲 적용', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  const themeInk = await page.locator('.app').evaluate(element => getComputedStyle(element).getPropertyValue('--ink').trim())
  expect(await card.locator('.hanja-reading').evaluate(element => {
    const reference = document.createElement('span')
    reference.style.color = getComputedStyle(element).getPropertyValue('--ink')
    element.append(reference)
    const matches = getComputedStyle(reference).color === getComputedStyle(element).color
    reference.remove()
    return matches
  })).toBe(true)
  expect(themeInk).toBeTruthy()
  await page.setViewportSize({ width: 360, height: 780 })
  await card.scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(await card.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  await page.screenshot({ path: 'artifacts/hanja-mobile.png' })
  await page.getByRole('button', { name: '집중 모드', exact: true }).click()
  await expect(card).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(card).toBeVisible()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('이 메모는 그대로 남아요.')
})
