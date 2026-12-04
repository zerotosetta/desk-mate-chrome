import { test, expect, chromium } from '@playwright/test'
import { resolve } from 'node:path'

test('production package overrides a new tab, reads Chrome identity and synchronizes notes', async () => {
  const extension = resolve('dist')
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true,
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  })
  try {
    // Keep tests deterministic; real source availability is verified separately.
    await context.route(/^https:\/\/(news\.google\.com|feeds\.feedburner\.com|feeds\.bbci\.co\.uk)\//, route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel><item><title>확장 테스트 기사</title><link>https://example.com/story</link></item></channel></rss>' }))
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('chrome://newtab/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const info = await page.evaluate(() => ({ protocol: location.protocol, manifest: chrome.runtime.getManifest() }))
    expect(info.protocol).toBe('chrome-extension:')
    expect(info.manifest.manifest_version).toBe(3)
    expect(info.manifest.chrome_url_overrides?.newtab).toBe('index.html')
    expect(info.manifest.permissions).toEqual(expect.arrayContaining(['identity', 'identity.email', 'favicon']))
    // This isolated Chromium profile has no signed-in user. The public API
    // must work without an OAuth client or an automatic consent prompt.
    expect(await page.evaluate(() => chrome.identity.getProfileUserInfo({ accountStatus: 'ANY' }))).toEqual({ email: '', id: '' })
    await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Chrome 계정으로 시작하세요' })).toBeVisible()
    await expect(page.locator('.google-account-error')).toHaveCount(0)
    const settingsOpened = context.waitForEvent('page')
    await page.getByRole('button', { name: 'Chrome 프로필 설정' }).click()
    const settings = await settingsOpened
    await expect(settings).toHaveURL('chrome://settings/people')
    await settings.close()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Google 앱', exact: true }).click()
    await expect(page.locator('.google-app-link')).toHaveCount(32)
    await page.waitForFunction(() => Array.from(document.querySelectorAll<HTMLImageElement>('.google-app-grid img')).every(image => image.complete && image.naturalWidth > 0))
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '첫 메모 쓰기' }).click()
    await page.getByRole('textbox', { name: '메모 제목', exact: true }).fill('확장 프로그램 메모')
    await page.getByRole('textbox', { name: '메모 내용', exact: true }).fill('Chrome 저장소에 남는 내용')
    await expect.poll(async () => page.evaluate(async () => {
      const data = await chrome.storage.local.get(null)
      return Object.values(data).some(value => value && typeof value === 'object' && 'body' in value && value.body === 'Chrome 저장소에 남는 내용')
    })).toBe(true)
    const second = await context.newPage()
    await second.goto('chrome://newtab/')
    await expect(second.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('Chrome 저장소에 남는 내용')
    await second.getByRole('textbox', { name: '메모 내용', exact: true }).fill('두 번째 새 탭에서 수정')
    await expect(page.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('두 번째 새 탭에서 수정')
    await expect(page.locator('.article-row')).toHaveCount(1)
    await page.getByRole('button', { name: '사이트 추가', exact: true }).click()
    await page.getByRole('textbox', { name: '사이트 이름', exact: true }).fill('Chrome 아이콘 확인')
    await page.getByRole('textbox', { name: '웹사이트 주소', exact: true }).fill('https://example.com/')
    await page.getByRole('button', { name: '바로가기 저장', exact: true }).click()
    const icon = page.getByRole('link', { name: 'Chrome 아이콘 확인', exact: true }).locator('img')
    await expect(icon).toHaveAttribute('src', /chrome-extension:\/\/[^/]+\/_favicon\//)
    await expect.poll(() => icon.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await expect(second.getByRole('link', { name: 'Chrome 아이콘 확인', exact: true })).toBeVisible()
    await second.getByRole('textbox', { name: '새 할 일', exact: true }).fill('확장에서 저장한 할 일')
    await second.getByRole('button', { name: '할 일 추가', exact: true }).click()
    await expect(page.getByRole('checkbox', { name: '확장에서 저장한 할 일 완료', exact: true })).toBeVisible()
    // Theme assets and Korean fonts must also work inside the MV3 package.
    const fontUrls: string[] = []
    page.on('request', request => { if (/\.woff2?(?:\?|$)/.test(request.url())) fontUrls.push(request.url()) })
    await page.getByRole('button', { name: '내 공간 꾸미기', exact: true }).click()
    await page.getByRole('button', { name: '테마 세트 관리', exact: true }).click()
    await page.getByRole('button', { name: '달빛 엘프의 숲 적용', exact: true }).click()
    await page.getByRole('button', { name: '완료', exact: true }).click()
    await expect(second.locator('.app')).toHaveAttribute('data-theme-id', 'preset:moonwood')
    await expect.poll(() => second.locator('.hero-art').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.fonts.check('16px "Gowun Batang"', '고요한 숲') && document.fonts.check('16px Cinzel', 'TEUM'))).toBe(true)
    expect(fontUrls.length).toBeGreaterThan(0)
    expect(fontUrls.every(url => url.startsWith('chrome-extension://'))).toBe(true)
    await second.reload()
    await expect(second.locator('.app')).toHaveAttribute('data-theme-id', 'preset:moonwood')
    await expect(second.getByRole('textbox', { name: '메모 내용', exact: true })).toHaveValue('두 번째 새 탭에서 수정')
    const dailyText = await page.getByRole('heading', { level: 1 }).textContent()
    const dailyCharacter = await page.locator('.hanja-panel').getAttribute('data-hanja')
    await context.setOffline(true)
    await second.reload()
    await expect(second.getByRole('heading', { level: 1 })).toHaveText(dailyText!)
    await expect(second.locator('.daily-wisdom')).toHaveAttribute('data-wisdom-id', (await page.locator('.daily-wisdom').getAttribute('data-wisdom-id'))!)
    await expect(second.locator('.hanja-panel')).toHaveAttribute('data-hanja', dailyCharacter!)
    await expect(second.locator('.hanja-character')).toBeVisible()
    expect(errors).toEqual([])
  } finally { await context.close() }
})
