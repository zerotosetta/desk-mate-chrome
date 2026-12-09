import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test.use({ timezoneId: 'Asia/Seoul' })
test.beforeEach(async ({ page, context }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
  await page.clock.install({ time: new Date('2026-12-09T03:00:00Z') })
  await page.goto('/')
})

const row = (page: Page, title: string) => page.locator('.dday-item').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
async function seed(page: Page) {
  await page.evaluate(() => {
    for (const [id, title, date] of [['inspection', '점검', '2026-12-08'], ['presentation', '발표', '2026-12-11']]) {
      localStorage.setItem(`teum:event:${id}`, JSON.stringify({ id, title, date, startTime: null, endTime: null, description: '기존 일정 메모', color: 'blue', updatedAt: 100, showDDay: true }))
    }
  })
  await page.reload()
}
async function saveAndClose(page: Page) {
  await page.getByRole('button', { name: '일정 저장', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
}

test('hides completed D-days across tabs while preserving calendar comments, undo and reopening', async ({ page, context }) => {
  await seed(page)
  const second = await context.newPage()
  await second.clock.install({ time: new Date('2026-12-09T03:00:00Z') })
  await second.goto('/')
  await page.getByRole('button', { name: '발표 캘린더 일정 수정', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: '일정 완료', exact: true })).not.toBeChecked()
  await expect(page.getByRole('textbox', { name: '일정 코멘트 (선택)', exact: true })).toHaveValue('')
  await page.getByRole('checkbox', { name: '일정 완료', exact: true }).check()
  await page.getByRole('textbox', { name: '일정 코멘트 (선택)', exact: true }).fill('준비를 마쳤어요\n다음 주 결과 공유')
  await saveAndClose(page)
  await expect(page.locator('.dday-item h3')).toHaveText(['점검'])
  await expect(row(second, '발표')).toHaveCount(0)
  await second.locator('.hero-calendar [data-date="2026-12-11"]').click()
  await expect(second.locator('.calendar-completed-label')).toHaveText('완료')
  await expect(second.locator('.calendar-event-comment')).toContainText('다음 주 결과 공유')
  await second.getByRole('button', { name: '발표 일정 수정', exact: true }).click()
  await expect(second.getByRole('textbox', { name: '일정 메모 (선택)', exact: true })).toHaveValue('기존 일정 메모')
  await second.getByRole('checkbox', { name: '일정 완료', exact: true }).uncheck()
  await second.getByRole('textbox', { name: '일정 코멘트 (선택)', exact: true }).fill('검토 의견 반영 중')
  await saveAndClose(second)
  await expect(row(page, '발표').getByRole('checkbox')).not.toBeChecked()
  await expect(page.locator('.dday-item h3')).toHaveText(['발표', '점검'])
  await expect(row(page, '점검').locator('.dday-badge')).toHaveText('D+1')
  await row(page, '발표').getByRole('checkbox').click()
  await expect(row(page, '발표')).toHaveCount(0)
  await expect(row(second, '발표')).toHaveCount(0)
  await second.locator('.hero-calendar [data-date="2026-12-11"]').click()
  await expect(second.locator('.calendar-completed-label')).toHaveText('완료')
  await expect(second.locator('.calendar-event-comment')).toHaveText('검토 의견 반영 중')
  await second.getByRole('button', { name: '발표 일정 삭제', exact: true }).click()
  await expect(row(page, '발표')).toHaveCount(0)
  await second.getByRole('button', { name: '삭제 취소', exact: true }).click()
  await second.getByRole('button', { name: '완료', exact: true }).click()
  await second.reload()
  await expect(row(second, '발표')).toHaveCount(0)
  await second.locator('.hero-calendar [data-date="2026-12-11"]').click()
  await second.getByRole('button', { name: '발표 일정 수정', exact: true }).click()
  await expect(second.getByRole('checkbox', { name: '일정 완료', exact: true })).toBeChecked()
  await expect(second.getByRole('textbox', { name: '일정 코멘트 (선택)', exact: true })).toHaveValue('검토 의견 반영 중')
  await expect(second.getByLabel('일정 날짜', { exact: true })).toHaveValue('2026-12-11')
  await second.getByRole('checkbox', { name: '일정 완료', exact: true }).uncheck()
  await second.getByRole('textbox', { name: '일정 코멘트 (선택)', exact: true }).fill('취소할 초안')
  await second.getByRole('button', { name: '편집 취소', exact: true }).click()
  await second.getByRole('button', { name: '완료', exact: true }).click()
  await expect(row(page, '발표')).toHaveCount(0)
  await row(page, '점검').getByRole('checkbox').click()
  await expect(second.locator('.dday-item')).toHaveCount(0)
  await expect(second.locator('.dday-empty')).toContainText('진행 중인 D-day가 없어요.')
  await expect(second.locator('.dday-empty')).toContainText('완료한 일정과 코멘트는 캘린더에 남아 있어요.')
  await second.locator('.hero-calendar [data-date="2026-12-11"]').click()
  await second.getByRole('button', { name: '발표 일정 수정', exact: true }).click()
  await second.getByRole('checkbox', { name: '일정 완료', exact: true }).uncheck()
  await saveAndClose(second)
  await expect(row(page, '발표').getByRole('checkbox')).not.toBeChecked()
  await expect(row(page, '발표').locator('.dday-comment')).toHaveText('검토 의견 반영 중')
  await expect(row(page, '점검')).toHaveCount(0)
})

test('changes the color daily until D-Day and keeps the strong color with D+ after the date', async ({ page }) => {
  await seed(page)
  const badge = row(page, '발표').locator('.dday-badge')
  const colors: string[] = []
  for (const [date, label] of [['09', 'D-2'], ['10', 'D-1'], ['11', 'D-Day'], ['12', 'D+1']]) {
    await page.clock.setSystemTime(new Date(`2026-12-${date}T03:00:00Z`))
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(badge).toHaveText(label!)
    colors.push(await badge.evaluate(element => getComputedStyle(element).backgroundColor))
  }
  expect(new Set(colors.slice(0, 3)).size).toBe(3)
  expect(colors[2]).toBe('rgb(83, 103, 74)')
  expect(colors[3]).toBe(colors[2])
})

test('fits progress controls and multiline comments in narrow and enlarged-text themed panels', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => {
    localStorage.setItem('teum:settings', JSON.stringify({ clearPanels: true, panelTextAdjustments: { title: 6, body: 6, caption: 6 } }))
    for (const [id, date, title, completedAt] of [['near', '2026-12-10', '내일 함께 확인할 일정', null], ['today', '2026-12-09', '오늘의 일정', null], ['done', '2026-12-01', '마친 일정', 1796785200000]] as const) {
      localStorage.setItem(`teum:event:${id}`, JSON.stringify({ id, date, title, completedAt, comment: '작은 기록을 남겨 두었어요.\n긴주소https://example.com/' + 'a'.repeat(80), startTime: null, endTime: null, description: '', color: 'blue', updatedAt: 100, showDDay: true }))
    }
  })
  for (const theme of ['wooriwibee', 'moonwood']) {
    await page.evaluate(id => localStorage.setItem('teum:activeThemeId', JSON.stringify(`preset:${id}`)), theme)
    await page.reload()
    await expect(page.locator('.app')).toHaveAttribute('data-theme-id', `preset:${theme}`)
    for (const width of [1440, 360]) {
      await page.setViewportSize({ width, height: 1000 })
      const panel = page.locator('.dday-panel')
      await panel.scrollIntoViewIfNeeded()
      expect(await panel.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await panel.screenshot({ path: `artifacts/event-progress-${theme}-${width}.png` })
    }
  }
  await page.getByRole('button', { name: '오늘의 일정 캘린더 일정 수정', exact: true }).click()
  const comment = page.getByRole('textbox', { name: '일정 코멘트 (선택)', exact: true })
  await expect(comment).toHaveAttribute('maxlength', '1000')
  await comment.scrollIntoViewIfNeeded()
  expect(await page.getByRole('dialog').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  await page.screenshot({ path: 'artifacts/event-progress-editor-mobile.png' })
})
