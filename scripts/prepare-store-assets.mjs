import { chromium } from '@playwright/test'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = join(root, 'store/assets')
const extension = join(root, 'dist')
mkdirSync(output, { recursive: true })
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium', headless: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul',
  viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
})
const screenshots = []
const errors = []
try {
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('chrome://newtab/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  const now = Date.now()
  const notes = [
    { id: 'store-note-1', title: '오늘의 작은 계획', body: '잠깐 멈추고, 나의 속도로.\n\n• 아침 햇살을 보며 차 한 잔\n• 떠오른 아이디어 세 줄 적기\n• 저녁에는 동네 산책하기\n\n오늘도 충분히 좋은 하루가 되기를.', color: 'butter', pinned: true, updatedAt: now },
    { id: 'store-note-2', title: '읽고 싶은 것들', body: '새로운 시선으로 일상을 바라보는 책.\n주말에는 작은 서점에 들러 보기.', color: 'sage', pinned: false, updatedAt: now - 1 },
  ]
  const sites = [
    ['google', 'Google', 'https://www.google.com/', 'search'],
    ['calendar', '캘린더', 'https://calendar.google.com/', 'calendar'],
    ['drive', '드라이브', 'https://drive.google.com/', 'drive'],
    ['youtube', 'YouTube', 'https://www.youtube.com/', 'youtube'],
  ].map(([id, title, url, icon], position) => ({ id, title, url, folderId: null, position, icon: `data:image/webp;base64,${readFileSync(join(root, `public/google/${icon}.webp`)).toString('base64')}` }))
  const todos = ['물 한 잔으로 하루 시작하기', '읽고 싶은 기사 저장하기', '오늘의 생각 메모하기'].map((text, i) => ({ id: `store-todo-${i}`, text, pinned: i === 1, createdAt: now + i, completedAt: i === 0 ? now : null }))
  await page.evaluate(async ({ notes, sites, todos }) => {
    const data = { 'teum:activeThemeId': 'preset:quietgrove' }
    for (const note of notes) data[`teum:note:${note.id}`] = note
    for (const site of sites) data[`teum:shortcut:${site.id}`] = site
    for (const todo of todos) data[`teum:todo:${todo.id}`] = todo
    const today = new Date()
    for (const [index, [title, offset, comment, completed]] of [
      ['주간 계획 정리', 0, '오늘의 우선순위 세 가지 정하기', false],
      ['동네 산책하기', 3, '', false],
      ['읽던 책 마무리', -1, '기억에 남는 문장을 적어 두었어요.', true],
    ].entries()) {
      const eventDate = new Date(today)
      eventDate.setDate(today.getDate() + offset)
      const date = `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}-${String(eventDate.getDate()).padStart(2, '0')}`
      const id = `store-event-${index}`
      data[`teum:event:${id}`] = { id, title, date, startTime: index === 0 ? '10:00' : '18:00', endTime: index === 0 ? '10:30' : null, description: '', color: index === 0 ? 'blue' : 'sage', updatedAt: Date.now(), showDDay: true, completedAt: completed ? Date.now() : null, comment }
    }
    await chrome.storage.local.set(data)
  }, { notes, sites, todos })
  await page.reload()
  await page.waitForFunction(() => document.querySelector('[aria-label="뉴스 새로고침"]')?.disabled === false && document.querySelector('.article-row'), undefined, { timeout: 30000 })
  const capture = async (file, description) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every(image => image.complete))
    await page.screenshot({ path: join(output, file), animations: 'disabled' })
    screenshots.push({ file, width: 1280, height: 800, description })
  }
  await capture('01-nature.png', '고요한 숲의 아침: 미니 달력, Google 검색, 바로가기와 할 일')
  await page.locator('.news-panel').evaluate(element => element.scrollIntoView({ block: 'start' }))
  await capture('02-news-notes.png', '실제 RSS 뉴스, 오늘의 한자와 예시 메모')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('button', { name: '내 공간 꾸미기', exact: true }).click()
  await page.getByRole('button', { name: '테마 세트 관리', exact: true }).click()
  await capture('03-theme-collection.png', '자연·판타지·위비로 구성된 추천 테마 5종')
  await page.getByRole('button', { name: '달빛 엘프의 숲 적용', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await capture('04-moonwood.png', '달빛 엘프의 숲 테마를 적용한 실제 새 탭')
  await page.getByRole('button', { name: '아트 바꾸기', exact: true }).click()
  await page.getByRole('button', { name: '위비와 푸른 아침 적용', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await capture('05-woori-wibee.png', '위비와 푸른 아침 테마를 적용한 실제 새 탭')
  await page.getByRole('button', { name: '구독 관리', exact: true }).click()
  const sourceIds = await page.getByRole('dialog').locator('input[data-feed-id]').evaluateAll(inputs => inputs.map(input => input.dataset.feedId))
  await page.getByRole('button', { name: '완료', exact: true }).click()
  const sources = await page.evaluate(async ids => {
    const data = await chrome.storage.local.get(null)
    return Object.fromEntries(ids.map(id => [id, data[`teum:cache:${id}`]?.articles?.length ?? 0]))
  }, sourceIds)
  if (errors.length) throw new Error(errors.join('\n'))
  copyFileSync(join(root, 'public/icons/icon-128.png'), join(output, 'icon-128.png'))
  const promo = await context.newPage()
  const art = `data:image/svg+xml;base64,${readFileSync(join(root, 'public/art/grove.svg')).toString('base64')}`
  const logo = `data:image/svg+xml;base64,${readFileSync(join(root, 'public/favicon.svg')).toString('base64')}`
  for (const [file, width, height] of [['promo-small.png', 440, 280], ['promo-marquee.png', 1400, 560]]) {
    await promo.setViewportSize({ width, height })
    await promo.setContent(`<!doctype html><html lang="ko"><meta charset="UTF-8"><style>*{box-sizing:border-box}body{margin:0;width:100vw;height:100vh;overflow:hidden;background:#f5f4ec;color:#354132;font-family:'Malgun Gothic',sans-serif}.art{position:absolute;right:-20%;top:0;height:100%;width:100%;object-fit:cover;opacity:.75}.veil{position:absolute;inset:0;background:linear-gradient(90deg,#f5f4ec 7%,#f5f4ece8 35%,#f5f4ec00 80%)}main{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding-left:9%}.logo{width:${width < 500 ? 45 : 70}px;height:auto}.word{font:normal ${width < 500 ? 46 : 110}px Georgia,serif;letter-spacing:-1px;margin-top:9px}p{font-size:${width < 500 ? 13 : 25}px;letter-spacing:2px;color:#66765a;margin:12px 0 0}</style><img class="art" src="${art}" alt=""><div class="veil"></div><main><img class="logo" src="${logo}" alt=""><div class="word">Woori station</div><p>나의 속도로 여는 하루</p></main></html>`)
    await promo.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0))
    await promo.screenshot({ path: join(output, file) })
  }
  const report = { screenshots, sources, runtimeErrors: errors, captureType: 'Actual packaged extension in an isolated profile; example events, notes, todos and manually assigned site icons; live RSS; no real account or personal data.', promotionalImages: ['promo-small.png (440×280)', 'promo-marquee.png (1400×560)'] }
  writeFileSync(join(output, 'capture-report.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
} finally { await context.close() }
