import { test, expect } from '@playwright/test'
import type { BrowserContext, Page } from '@playwright/test'

function feed(category: string) {
  return `<?xml version="1.0"?><rss><channel><item><title>${category} 테스트 기사</title><link>https://example.com/${category}</link><source>테스트 매체</source><pubDate>${new Date().toUTCString()}</pubDate></item></channel></rss>`
}
async function mockFeeds(context: BrowserContext) {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: feed(route.request().url().split('/').pop()!) }))
}
async function createNote(page: Page, title: string, body: string) {
  await page.getByRole('button', { name: '새 메모', exact: true }).click()
  await page.getByRole('textbox', { name: '메모 제목', exact: true }).fill(title)
  await page.getByRole('textbox', { name: '메모 내용', exact: true }).fill(body)
  await expect(page.getByRole('status').filter({ hasText: '메모는 이 브라우저' })).toBeVisible()
}

test.beforeEach(async ({ context, page }) => { await mockFeeds(context); await page.goto('/') })

test('notes persist, synchronize across tabs, pin, export, and undo deletion', async ({ context, page }) => {
  await createNote(page, '첫 생각', '새 탭에서도 기억할 내용')
  await page.getByRole('button', { name: '세이지 메모' }).click()
  await page.getByRole('button', { name: '메모 고정', exact: true }).click()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: '메모 다운로드' }).click()
  const download = await downloadEvent
  expect(download.suggestedFilename()).toBe('첫 생각.txt')
  await page.reload()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('새 탭에서도 기억할 내용')
  await expect(page.getByRole('button', { name: '세이지 메모' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: '메모 고정 해제' })).toBeVisible()
  const second = await context.newPage()
  await second.goto('/')
  await createNote(second, '두 번째 생각', '다른 탭의 메모')
  await expect(page.getByRole('button', { name: '두 번째 생각', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '첫 생각', exact: true }).click()
  await page.getByRole('textbox', { name: '메모 내용', exact: true }).fill('첫 메모 수정')
  await second.getByRole('textbox', { name: '메모 내용', exact: true }).fill('두 번째 메모 수정')
  await page.reload()
  await page.getByRole('button', { name: '두 번째 생각', exact: true }).click()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('두 번째 메모 수정')
  await page.getByRole('button', { name: '첫 생각', exact: true }).click()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('첫 메모 수정')
  await page.getByRole('button', { name: '메모 삭제' }).click()
  await page.getByRole('button', { name: '되돌리기' }).click()
  await expect(page.getByRole('textbox', { name: '메모 제목', exact: true })).toHaveValue('첫 생각')
})

test('art, accent, nickname and clock settings persist; focus mode exits with Escape', async ({ page }) => {
  await page.getByRole('button', { name: '내 공간 꾸미기' }).click()
  await page.getByRole('button', { name: /사막의 오후/ }).click()
  await page.getByRole('button', { name: '테라코타', exact: true }).click()
  await page.getByRole('textbox', { name: '어떻게 불러드릴까요?' }).fill('우리')
  await page.getByRole('checkbox', { name: /시계 표시/ }).uncheck()
  await page.getByRole('button', { name: '완료' }).click()
  await page.reload()
  await expect(page.locator('.hero-greeting')).toContainText('우리님, ')
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('우리님, 잠깐 쉬어가요.')
  await expect(page.locator('.hero-art')).toHaveAttribute('src', 'art/dunes.svg')
  await expect(page.locator('.app')).toHaveClass(/theme-clay/)
  await expect(page.locator('.clock')).toHaveCount(0)
  await page.getByRole('button', { name: '집중 모드', exact: true }).click()
  await expect(page.getByRole('heading', { name: /오늘의 소식/ })).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: /오늘의 소식/ })).toBeVisible()
})

test('news filtering, saving, refresh and source selection work', async ({ page }) => {
  await expect(page.locator('.article-row')).toHaveCount(3)
  await page.getByRole('button', { name: '테크', exact: true }).click()
  await expect(page.locator('.article-row')).toHaveCount(1)
  await page.getByRole('button', { name: '뉴스 저장: tech 테스트 기사', exact: true }).click()
  await page.getByRole('button', { name: /저장한 소식/ }).click()
  await expect(page.getByRole('link', { name: 'tech 테스트 기사' })).toHaveAttribute('rel', 'noopener noreferrer')
  await page.reload()
  await page.getByRole('button', { name: /저장한 소식/ }).click()
  await expect(page.locator('.article-row')).toHaveCount(1)
  await page.getByRole('button', { name: '구독 관리' }).click()
  for (const input of await page.getByRole('dialog').getByRole('checkbox').all()) await input.uncheck()
  await page.getByRole('button', { name: '완료' }).click()
  await page.getByRole('button', { name: '전체', exact: true }).click()
  await expect(page.getByText('아직 모아둔 소식이 없어요')).toBeVisible()
  await page.getByRole('button', { name: /저장한 소식/ }).click()
  await expect(page.locator('.article-row')).toHaveCount(1)
})

test('custom image upload persists and invalid image types show a useful error', async ({ page }) => {
  await page.getByRole('button', { name: '내 공간 꾸미기' }).click()
  const fileInput = page.getByLabel('아트 이미지 파일')
  await fileInput.setInputFiles({ name: 'wrong.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') })
  await expect(page.getByRole('alert')).toContainText('JPG, PNG, WebP')
  await fileInput.setInputFiles('public/icons/icon-128.png')
  await expect(page.getByRole('button', { name: '내가 담은 풍경' })).toBeVisible()
  await page.getByRole('button', { name: '완료' }).click()
  await page.reload()
  await expect(page.locator('.hero-art')).toHaveAttribute('src', /^data:image\/jpeg;base64,/)
})

test('cached news remains available when a refresh fails', async ({ context, page }) => {
  await expect(page.locator('.article-row')).toHaveCount(3)
  await expect(page.getByRole('button', { name: '뉴스 새로고침' })).toBeEnabled()
  await context.route('**/feeds/*', route => route.abort())
  await page.getByRole('button', { name: '뉴스 새로고침' }).click()
  await expect(page.getByText(/Google 뉴스에 연결하지 못했어요/)).toBeVisible()
  await expect(page.locator('.article-row')).toHaveCount(3)
})

test('small layouts have no horizontal overflow and dialogs remain keyboard accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: '내 공간 꾸미기' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '내 공간 꾸미기' })).toBeFocused()
})

test('failed memo saves keep the draft and can be retried', async ({ page }) => {
  await page.evaluate(() => {
    const state = window as typeof window & { failSaves: boolean }
    state.failSaves = true
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('teum:note:') && state.failSaves) throw new DOMException('Storage full', 'QuotaExceededError')
      setItem.call(this, key, value)
    }
  })
  await page.getByRole('button', { name: '첫 메모 쓰기' }).click()
  await page.getByRole('textbox', { name: '메모 내용', exact: true }).fill('실패해도 유지되는 생각')
  await expect(page.getByRole('alert')).toContainText('저장하지 못했어요')
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('실패해도 유지되는 생각')
  await page.evaluate(() => { (window as typeof window & { failSaves: boolean }).failSaves = false })
  await page.getByRole('button', { name: '다시 시도', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('실패해도 유지되는 생각')
})
