// @vitest-environment node
import { expect, it } from 'vitest'
import { BASE_DESIGN, contrastRatio, isThemeAsset, isThemeImage, makeThemeAsset, parseThemeDesign, parseThemeSet, THEME_PRESETS, themeBackdropStyle, themeImage, themeStyle } from './themes'

it('repairs invalid appearance preferences without allowing external image or CSS injection', () => {
  expect(parseThemeDesign(null)).toEqual(BASE_DESIGN)
  expect(parseThemeDesign({ heroTextColor: '#ABCDEF' }).calendarTextColor).toBe('#f5f4ee')
  expect(parseThemeDesign({ heroTextColor: '#ABCDEF', calendarTextColor: 'url(https://evil.example)' }).calendarTextColor).toBe('#f5f4ee')
  expect(parseThemeDesign({ heroTextColor: '#ABCDEF', calendarTextColor: '#123456' })).toMatchObject({ heroTextColor: '#abcdef', calendarTextColor: '#123456' })
  expect(parseThemeDesign({ calendarTextColor: '#10263b' })).toMatchObject({ calendarSaturdayColor: '#c5d9ed', calendarSundayColor: '#e9bdc3' })
  expect(parseThemeDesign({ calendarTextColor: '#ffffff', calendarSaturdayColor: '#ABCDEF', calendarSundayColor: 'var(--injected)' })).toMatchObject({ calendarSaturdayColor: '#abcdef', calendarSundayColor: '#e9bdc3' })
  const design = parseThemeDesign({ backgroundColor: 'red; background:url(https://evil.example)', mainImage: 'javascript:alert(1)', bodyFont: 'remote-font', heroShade: Infinity, backgroundOpacity: 999, textColor: '#ABCDEF' })
  expect(design).toMatchObject({ backgroundColor: BASE_DESIGN.backgroundColor, mainImage: BASE_DESIGN.mainImage, bodyFont: BASE_DESIGN.bodyFont, heroShade: BASE_DESIGN.heroShade, backgroundOpacity: 100, textColor: '#abcdef' })
  for (const source of ['https://example.com/photo.png', '../secret', 'data:image/svg+xml,<svg/>', 'theme-asset:bad']) expect(isThemeImage(source)).toBe(false)
  expect(themeImage('https://example.com/photo.png', {})).toBeNull()
})
it('preserves saved set identities and rejects malformed library entries', () => {
  expect(parseThemeSet({ id: 'preset:moonwood', name: 'spoof', design: BASE_DESIGN })).toBeNull()
  expect(parseThemeSet({ id: 'user:11111111-1111-1111-1111-111111111111', name: '  나의 테마  ', design: BASE_DESIGN })).toMatchObject({ name: '나의 테마', updatedAt: 0, design: BASE_DESIGN })
  expect(parseThemeSet({ id: 'user:11111111-1111-1111-1111-111111111111', name: ' ', design: BASE_DESIGN })).toBeNull()
})
it('defaults missing glass settings to clear, bounds saved values, and preserves custom settings', () => {
  expect(parseThemeDesign({ calendarTextColor: '#f5f4ee' })).toMatchObject({ calendarTransparency: 96, calendarBlur: 0 })
  expect(parseThemeDesign({ calendarTextColor: '#10263b' })).toMatchObject({ calendarTransparency: 96, calendarBlur: 0 })
  expect(parseThemeDesign({ calendarTransparency: 86, calendarBlur: 12 })).toMatchObject({ calendarTransparency: 86, calendarBlur: 12 })
  expect(parseThemeDesign({ calendarTransparency: 100, calendarBlur: 0 })).toMatchObject({ calendarTransparency: 100, calendarBlur: 0 })
  expect(parseThemeDesign({ calendarTransparency: 0, calendarBlur: 30 })).toMatchObject({ calendarTransparency: 0, calendarBlur: 30 })
  expect(parseThemeDesign({ calendarTransparency: 500, calendarBlur: -10 })).toMatchObject({ calendarTransparency: 100, calendarBlur: 0 })
  expect(parseThemeDesign({ calendarTransparency: -1, calendarBlur: 100 })).toMatchObject({ calendarTransparency: 0, calendarBlur: 30 })
  for (const invalid of [null, '0', NaN, Infinity]) {
    expect(parseThemeDesign({ calendarTransparency: invalid, calendarBlur: invalid })).toMatchObject({ calendarTransparency: 96, calendarBlur: 0 })
  }
})
it('includes natural, fantasy and Woori Wibee sets with readable palettes', () => {
  expect(THEME_PRESETS).toHaveLength(5)
  expect(THEME_PRESETS.find(theme => theme.id === 'preset:quietgrove')?.design.mainImage).toBe('art/grove.svg')
  expect(new Set(THEME_PRESETS.map(theme => theme.design.mainImage)).size).toBe(5)
  for (const theme of THEME_PRESETS) {
    expect(contrastRatio(theme.design.textColor, theme.design.surfaceColor)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(theme.design.textColor, theme.design.backgroundColor)).toBeGreaterThanOrEqual(4.5)
    const style = themeStyle(theme.design) as Record<string, string>
    expect(contrastRatio(style['--on-accent']!, theme.design.accentColor)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(style['--muted']!, theme.design.surfaceColor)).toBeGreaterThanOrEqual(4.5)
  }
})
it('deduplicates identical uploaded image bytes independently of the filename', async () => {
  const first = await makeThemeAsset('data:image/png;base64,YQ==', 'one.png')
  const second = await makeThemeAsset('data:image/png;base64,YQ==', 'renamed.png')
  expect(first.id).toBe(second.id)
  expect(isThemeAsset(first)).toBe(true)
  expect(isThemeAsset({ ...first, data: 'data:image/svg+xml,<svg onload=alert(1)/>' })).toBe(false)
  expect(themeImage(first.id, { [first.id]: first })).toBe(first.data)
  expect(themeImage(first.id, {})).toBeNull()
})
it('builds bounded pattern or image backgrounds with a safe missing-image fallback', () => {
  expect(themeBackdropStyle({ ...BASE_DESIGN, backgroundMode: 'color' }, {})).toEqual({})
  expect(themeBackdropStyle(BASE_DESIGN, {})).toMatchObject({ opacity: 0.12, backgroundSize: '120px 120px' })
  expect(themeBackdropStyle({ ...BASE_DESIGN, backgroundMode: 'image', backgroundImage: null }, {})).toEqual({})
  expect(themeBackdropStyle({ ...BASE_DESIGN, backgroundMode: 'image', backgroundImage: 'art/grove.svg' }, {})).toMatchObject({ backgroundImage: 'url("art/grove.svg")', backgroundSize: 'cover' })
})
