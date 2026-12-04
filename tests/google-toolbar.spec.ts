import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

interface IdentityFixture {
  email: string
  rejectConsent: boolean
  tokenRequests: { interactive?: boolean }[]
  cleared: number
  opened: string[]
  changeAccount: (email: string) => void
}
declare global { interface Window { identityFixture: IdentityFixture } }

async function installIdentity(page: Page, configured = false) {
  await page.addInitScript(({ configured }) => {
    const listeners = new Set<() => void>()
    const fixture: IdentityFixture = {
      email: 'reader@example.com', rejectConsent: false, tokenRequests: [], cleared: 0, opened: [],
      changeAccount(email) { fixture.email = email; listeners.forEach(listener => listener()) },
    }
    window.identityFixture = fixture
    Object.defineProperty(window, 'chrome', { configurable: true, value: {
      runtime: { id: 'identity-test-extension', getManifest: () => configured ? { oauth2: { client_id: 'test.apps.googleusercontent.com' } } : {} },
      identity: {
        getProfileUserInfo: async () => ({ id: fixture.email ? 'test-account' : '', email: fixture.email }),
        getAuthToken: async (details: { interactive?: boolean }) => {
          fixture.tokenRequests.push(details)
          if (fixture.rejectConsent) throw new Error('User declined consent')
          return { token: 'fixture-access-token' }
        },
        clearAllCachedAuthTokens: async () => { fixture.cleared++ },
        removeCachedAuthToken: async () => undefined,
        onSignInChanged: { addListener: (callback: () => void) => listeners.add(callback), removeListener: (callback: () => void) => listeners.delete(callback) },
      },
      tabs: { create: async ({ url }: { url: string }) => { fixture.opened.push(url) } },
    } })
  }, { configured })
}

test.beforeEach(async ({ context }) => {
  await context.route('**/feeds/*', route => route.fulfill({ contentType: 'application/xml', body: '<rss><channel/></rss>' }))
  await context.route('https://openidconnect.googleapis.com/v1/userinfo', route => route.fulfill({ json: { sub: 'test-account', email: 'reader@example.com', name: '테스트 사용자', picture: 'https://lh3.googleusercontent.com/fixture-photo' } }))
  await context.route('https://lh3.googleusercontent.com/fixture-photo', route => route.fulfill({ path: 'public/icons/icon-128.png', contentType: 'image/png' }))
})

test('Google launcher lists real service links and filters apps without requiring login', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Gmail', exact: true })).toHaveAttribute('href', 'https://mail.google.com/mail/')
  await expect(page.getByRole('link', { name: '이미지', exact: true })).toHaveAttribute('href', 'https://www.google.com/imghp?hl=ko')
  await page.getByRole('button', { name: 'Google 앱', exact: true }).click()
  const panel = page.getByRole('dialog', { name: 'Google 앱 목록' })
  await expect(panel.locator('.google-app-link')).toHaveCount(32)
  await page.waitForFunction(() => Array.from(document.querySelectorAll<HTMLImageElement>('.google-app-grid img')).every(image => image.complete && image.naturalWidth > 0))
  await page.getByRole('searchbox', { name: 'Google 앱 찾기' }).fill('드라이브')
  await expect(panel.locator('.google-app-link')).toHaveCount(1)
  await context.route('https://drive.google.com/', route => route.fulfill({ contentType: 'text/html', body: '<title>Drive navigation check</title>' }))
  const popup = page.waitForEvent('popup')
  await panel.getByRole('link', { name: '드라이브', exact: true }).click()
  const destination = await popup
  await expect(destination).toHaveURL('https://drive.google.com/')
  await expect(panel).toHaveCount(0)
})

test('account email works without OAuth and responds to account changes and sign-out', async ({ page }) => {
  await installIdentity(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
  const panel = page.getByRole('dialog', { name: 'Google 계정 메뉴' })
  await expect(panel.getByText('reader@example.com', { exact: true })).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Google 프로필 연결' })).toHaveCount(0)
  expect(await page.evaluate(() => window.identityFixture.tokenRequests)).toEqual([])
  await panel.getByRole('button', { name: 'Chrome 프로필 설정' }).click()
  expect(await page.evaluate(() => window.identityFixture.opened)).toEqual(['chrome://settings/people'])
  await expect(panel.getByRole('link', { name: 'Google 계정 선택' })).toHaveAttribute('href', /accounts\.google\.com\/AccountChooser/)
  await page.evaluate(() => window.identityFixture.changeAccount('another@example.com'))
  await expect(panel.getByText('another@example.com', { exact: true })).toBeVisible()
  await expect(panel.getByText('reader@example.com', { exact: true })).toHaveCount(0)
  await page.evaluate(() => window.identityFixture.changeAccount(''))
  await expect(panel.getByRole('heading', { name: 'Chrome 계정으로 시작하세요' })).toBeVisible()
  await expect(panel.locator('.google-profile-email')).toHaveCount(0)
})

test('optional name/photo connection is user initiated and stores no tokens or profile data', async ({ page }) => {
  await installIdentity(page, true)
  await page.goto('/')
  await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
  const panel = page.getByRole('dialog', { name: 'Google 계정 메뉴' })
  await expect(panel.getByText('reader@example.com', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => window.identityFixture.tokenRequests)).toEqual([])
  await panel.getByRole('button', { name: 'Google 프로필 연결' }).click()
  await expect(panel.getByRole('heading', { name: '테스트 사용자' })).toBeVisible()
  await expect(panel.locator('.google-profile-summary img')).toHaveAttribute('src', 'https://lh3.googleusercontent.com/fixture-photo')
  expect(await page.evaluate(() => window.identityFixture.tokenRequests[0]?.interactive)).toBe(true)
  const saved = await page.evaluate(() => JSON.stringify(localStorage))
  expect(saved).not.toContain('fixture-access-token')
  expect(saved).not.toContain('reader@example.com')
  expect(saved).not.toContain('테스트 사용자')
  await page.reload()
  await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
  await expect(panel.getByRole('heading', { name: '테스트 사용자' })).toBeVisible()
  expect(await page.evaluate(() => window.identityFixture.tokenRequests.every(request => request.interactive === false))).toBe(true)
  await panel.getByRole('button', { name: '이름·사진 표시 끄기' }).click()
  await expect(panel.getByRole('heading', { name: '테스트 사용자' })).toHaveCount(0)
  await expect(panel.getByText('reader@example.com', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => window.identityFixture.cleared)).toBe(1)
  await page.reload()
  await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
  await expect(panel.getByText('reader@example.com', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => window.identityFixture.tokenRequests)).toEqual([])
})

test('declining consent preserves Chrome email and allows retry', async ({ page }) => {
  await installIdentity(page, true)
  await page.goto('/')
  await page.evaluate(() => { window.identityFixture.rejectConsent = true })
  await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
  const panel = page.getByRole('dialog', { name: 'Google 계정 메뉴' })
  await expect(panel.getByText('reader@example.com', { exact: true })).toBeVisible()
  await panel.getByRole('button', { name: 'Google 프로필 연결' }).click()
  await expect(panel.getByRole('status')).toContainText('연결을 완료하지 못했어요')
  await expect(panel.getByText('reader@example.com', { exact: true })).toBeVisible()
  await page.evaluate(() => { window.identityFixture.rejectConsent = false })
  await panel.getByRole('button', { name: 'Google 프로필 연결' }).click()
  await expect(panel.getByRole('heading', { name: '테스트 사용자' })).toBeVisible()
})

test('launcher is reachable on small screens, closes on Escape/outside click, and restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const trigger = page.getByRole('button', { name: 'Google 앱', exact: true })
  await trigger.click()
  const panel = page.getByRole('dialog', { name: 'Google 앱 목록' })
  const bounds = await panel.boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(360)
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await trigger.click()
  await page.locator('.brand').click()
  await expect(panel).toHaveCount(0)
  await page.getByRole('button', { name: 'Google 계정', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chrome에서 계정을 확인하세요' })).toBeVisible()
})
