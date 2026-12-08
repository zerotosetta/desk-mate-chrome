import type { CSSProperties } from 'react'
import type { ThemeAsset, ThemeDesign, ThemeFont, ThemePattern, ThemeSet } from '../types'
import { isImageData } from './personalization'

export const THEME_ART = [
  { value: 'themes/moonwood.png', name: '달빛 엘프의 숲' },
  { value: 'themes/stararchive.png', name: '별의 마법서고' },
  { value: 'themes/dragonkeep.png', name: '황금빛 용의 성' },
  { value: 'themes/woori-wibee.png', name: '위비와 푸른 아침' },
  { value: 'art/grove.svg', name: '고요한 숲' }, { value: 'art/dunes.svg', name: '사막의 오후' }, { value: 'art/tide.svg', name: '푸른 여운' },
] as const
export const THEME_FONTS: { id: ThemeFont; name: string; family: string }[] = [
  { id: 'system', name: '기본 고딕', family: "'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif" },
  { id: 'batang', name: '고운바탕 · 서정적인 명조', family: "'Gowun Batang', Georgia, serif" },
  { id: 'dodum', name: '고운돋움 · 부드러운 고딕', family: "'Gowun Dodum', 'Malgun Gothic', sans-serif" },
  { id: 'cinzel', name: 'Cinzel + 고운바탕 · 고전적인 장식체', family: "'Cinzel', 'Gowun Batang', serif" },
]
export const THEME_PATTERNS: { id: ThemePattern; name: string }[] = [{ id: 'stars', name: '별자리' }, { id: 'leaves', name: '엘프의 잎사귀' }, { id: 'runes', name: '마법진' }, { id: 'scales', name: '용의 비늘' }, { id: 'honeycomb', name: '벌집' }]
export const BASE_DESIGN: ThemeDesign = {
  calendarSaturdayColor: '#c5d9ed', calendarSundayColor: '#e9bdc3',
  calendarTransparency: 96, calendarBlur: 0,
  backgroundMode: 'pattern', backgroundColor: '#0c211d', backgroundPattern: 'leaves', backgroundImage: null, backgroundOpacity: 12,
  mainImage: 'themes/moonwood.png', heroShade: 32, heroTextColor: '#f4f3dc', calendarTextColor: '#f5f4ee', surfaceColor: '#17312b', textColor: '#e4eddd', accentColor: '#b6d796', bodyFont: 'batang', headingFont: 'cinzel',
}
export const THEME_PRESETS: ThemeSet[] = [
  { id: 'preset:quietgrove', name: '고요한 숲의 아침', description: '크림색 햇살과 세이지빛 풍경, 자연의 편안한 여백.', updatedAt: 0, design: { ...BASE_DESIGN, backgroundColor: '#f5f4ec', backgroundPattern: 'leaves', backgroundOpacity: 5, mainImage: 'art/grove.svg', heroShade: 0, heroTextColor: '#394b35', calendarTextColor: '#f5f4ee', calendarSaturdayColor: '#c5d9ed', calendarSundayColor: '#e9bdc3', surfaceColor: '#fdfef9', textColor: '#354132', accentColor: '#536b49', bodyFont: 'dodum', headingFont: 'batang' } },
  { id: 'preset:moonwood', name: '달빛 엘프의 숲', description: '은빛 달과 깊은 초록, 잎사귀 사이의 작은 휴식.', updatedAt: 0, design: { ...BASE_DESIGN } },
  { id: 'preset:stararchive', name: '별의 마법서고', description: '별을 읽는 서재, 남보라색 밤과 오래된 황동빛.', updatedAt: 0, design: { ...BASE_DESIGN, backgroundColor: '#13182c', backgroundPattern: 'runes', mainImage: 'themes/stararchive.png', heroTextColor: '#fff2d6', calendarTextColor: '#f5f4ee', surfaceColor: '#202740', textColor: '#e6e8f7', accentColor: '#dfc086', bodyFont: 'dodum', headingFont: 'cinzel', backgroundOpacity: 10 } },
  { id: 'preset:dragonkeep', name: '황금빛 용의 성', description: '새벽의 성채, 따뜻한 양피지와 금빛 비늘의 기록.', updatedAt: 0, design: { ...BASE_DESIGN, backgroundColor: '#f0e6d0', backgroundPattern: 'scales', mainImage: 'themes/dragonkeep.png', heroTextColor: '#fff6e3', calendarTextColor: '#f5f4ee', surfaceColor: '#fff7e8', textColor: '#4a3828', accentColor: '#865027', bodyFont: 'batang', headingFont: 'batang', backgroundOpacity: 9, heroShade: 44 } },
  { id: 'preset:wooriwibee', name: '위비와 푸른 아침', description: '우리은행 블루와 위비, 맑은 하늘 아래 기분 좋은 시작.', updatedAt: 0, design: { ...BASE_DESIGN, backgroundColor: '#eff8fd', backgroundPattern: 'honeycomb', backgroundOpacity: 6, mainImage: 'themes/woori-wibee.png', heroShade: 0, heroTextColor: '#005187', calendarTextColor: '#f5f4ee', calendarSaturdayColor: '#c5d9ed', calendarSundayColor: '#e9bdc3', surfaceColor: '#ffffff', textColor: '#163e59', accentColor: '#0067ac', bodyFont: 'dodum', headingFont: 'dodum' } },
]
export const isHexColor = (value: unknown): value is string => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
export const isThemeImage = (value: unknown): value is string => typeof value === 'string' && (THEME_ART.some(art => art.value === value) || /^theme-asset:[\da-f]{64}$/.test(value))
const numberIn = (value: unknown, min: number, max: number, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
export function parseThemeDesign(value: unknown): ThemeDesign {
  const data = value && typeof value === 'object' ? value as Partial<ThemeDesign> : {}
  const color = (value: unknown, fallback: string) => isHexColor(value) ? value.toLowerCase() : fallback
  const font = (value: unknown, fallback: ThemeFont) => THEME_FONTS.some(font => font.id === value) ? value as ThemeFont : fallback
  const calendarTextColor = color(data.calendarTextColor, BASE_DESIGN.calendarTextColor)
  return {
    backgroundMode: ['color', 'pattern', 'image'].includes(data.backgroundMode ?? '') ? data.backgroundMode! : BASE_DESIGN.backgroundMode,
    backgroundColor: color(data.backgroundColor, BASE_DESIGN.backgroundColor),
    backgroundPattern: THEME_PATTERNS.some(pattern => pattern.id === data.backgroundPattern) ? data.backgroundPattern! : BASE_DESIGN.backgroundPattern,
    backgroundImage: isThemeImage(data.backgroundImage) ? data.backgroundImage : null,
    backgroundOpacity: numberIn(data.backgroundOpacity, 0, 100, BASE_DESIGN.backgroundOpacity),
    mainImage: isThemeImage(data.mainImage) ? data.mainImage : BASE_DESIGN.mainImage,
    heroShade: numberIn(data.heroShade, 0, 85, BASE_DESIGN.heroShade),
    heroTextColor: color(data.heroTextColor, BASE_DESIGN.heroTextColor), surfaceColor: color(data.surfaceColor, BASE_DESIGN.surfaceColor),
    calendarTextColor,
    calendarSaturdayColor: color(data.calendarSaturdayColor, BASE_DESIGN.calendarSaturdayColor),
    calendarSundayColor: color(data.calendarSundayColor, BASE_DESIGN.calendarSundayColor),
    calendarTransparency: numberIn(data.calendarTransparency, 0, 100, BASE_DESIGN.calendarTransparency),
    calendarBlur: numberIn(data.calendarBlur, 0, 30, BASE_DESIGN.calendarBlur),
    textColor: color(data.textColor, BASE_DESIGN.textColor), accentColor: color(data.accentColor, BASE_DESIGN.accentColor),
    bodyFont: font(data.bodyFont, BASE_DESIGN.bodyFont), headingFont: font(data.headingFont, BASE_DESIGN.headingFont),
  }
}
export function parseThemeSet(value: unknown): ThemeSet | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Partial<ThemeSet>
  if (typeof item.id !== 'string' || !/^user:[\da-f-]{36}$/.test(item.id) || typeof item.name !== 'string' || !item.name.trim() || !item.design || typeof item.design !== 'object') return null
  return { id: item.id, name: item.name.trim().slice(0, 40), description: typeof item.description === 'string' ? item.description.slice(0, 120) : '', design: parseThemeDesign(item.design), updatedAt: numberIn(item.updatedAt, 0, 8640000000000000, 0) }
}
export function isThemeAsset(value: unknown): value is ThemeAsset {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<ThemeAsset>
  return typeof item.id === 'string' && /^theme-asset:[\da-f]{64}$/.test(item.id) && typeof item.name === 'string' && isImageData(item.data) && item.data.length <= 2 * 1024 * 1024
}
export function themeImage(ref: string | null, assets: Record<string, ThemeAsset>): string | null {
  if (!ref || !isThemeImage(ref)) return null
  return THEME_ART.some(art => art.value === ref) ? ref : assets[ref]?.data ?? null
}
export async function makeThemeAsset(data: string, name: string): Promise<ThemeAsset> {
  const bytes = new TextEncoder().encode(data)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  const id = `theme-asset:${Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('')}`
  return { id, name: name.slice(0, 80), data }
}
function rgb(hex: string): number[] { return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)) }
export function mixColor(foreground: string, background: string, weight: number): string {
  const first = rgb(foreground); const second = rgb(background)
  return `#${first.map((value, index) => Math.round(value * weight + second[index]! * (1 - weight)).toString(16).padStart(2, '0')).join('')}`
}
function luminance(color: string): number {
  const linear = rgb(color).map(value => { const channel = value / 255; return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4 })
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722
}
export function contrastRatio(first: string, second: string): number { const a = luminance(first); const b = luminance(second); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) }
export function themeStyle(design: ThemeDesign): CSSProperties {
  const calendarOpacity = (100 - design.calendarTransparency) / 100
  const panelSurface = design.surfaceColor
  const panelAnchor = contrastRatio(panelSurface, '#ffffff') > contrastRatio(panelSurface, '#172018') ? '#ffffff' : '#172018'
  const strongerInk = mixColor(design.textColor, panelAnchor, 0.88)
  // Preserve custom text that already has higher contrast than the adjusted color.
  const panelInk = contrastRatio(strongerInk, panelSurface) >= contrastRatio(design.textColor, panelSurface) ? strongerInk : design.textColor
  return {
    '--panel-surface': panelSurface, '--panel-ink': panelInk,
    '--panel-muted': mixColor(panelInk, panelSurface, 0.86), '--panel-subtle': mixColor(panelInk, panelSurface, 0.78),
    '--panel-border': mixColor(panelInk, panelSurface, 0.26), '--panel-divider': mixColor(panelInk, panelSurface, 0.18),
    '--calendar-saturday-ink': design.calendarSaturdayColor, '--calendar-sunday-ink': design.calendarSundayColor,
    '--calendar-glass-tint': `rgb(${luminance(design.calendarTextColor) > 0.5 ? '16 32 46' : '255 255 255'} / ${calendarOpacity})`,
    '--calendar-glass-sheen': `rgb(255 255 255 / ${calendarOpacity / 2})`,
    '--calendar-glass-solid': luminance(design.calendarTextColor) > 0.5 ? '#1c2d3b' : '#f5f7f9',
    '--theme-bg': design.backgroundColor, '--surface': design.surfaceColor, '--surface-soft': mixColor(design.accentColor, design.surfaceColor, 0.08),
    '--ink': design.textColor, '--muted': mixColor(design.textColor, design.surfaceColor, 0.74), '--subtle': mixColor(design.textColor, design.surfaceColor, 0.6),
    '--border': mixColor(design.textColor, design.surfaceColor, 0.18), '--accent': design.accentColor, '--accent-light': mixColor(design.accentColor, design.surfaceColor, 0.15),
    '--accent-hover': mixColor(design.accentColor, design.textColor, 0.84), '--on-accent': contrastRatio(design.accentColor, '#ffffff') > contrastRatio(design.accentColor, '#172018') ? '#ffffff' : '#172018',
    '--font-body': THEME_FONTS.find(font => font.id === design.bodyFont)!.family, '--font-display': THEME_FONTS.find(font => font.id === design.headingFont)!.family,
    '--hero-ink': design.heroTextColor, '--calendar-ink': design.calendarTextColor, '--hero-shadow': luminance(design.heroTextColor) > 0.5 ? '0 2px 18px #0008' : 'none', colorScheme: luminance(design.surfaceColor) < 0.2 ? 'dark' : 'light',
  } as CSSProperties
}
export function themeBackdropStyle(design: ThemeDesign, assets: Record<string, ThemeAsset>): CSSProperties {
  if (design.backgroundMode === 'color') return {}
  if (design.backgroundMode === 'image') {
    const source = themeImage(design.backgroundImage, assets)
    return source ? { backgroundImage: `url("${source}")`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: design.backgroundOpacity / 100 } : {}
  }
  const motifs: Record<ThemePattern, string> = {
    stars: '<path d="M24 14v20m-10-10h20M94 82v12m-6-6h12"/><circle cx="79" cy="26" r="1.5"/><circle cx="45" cy="91" r="1"/><path d="m62 58 18-12 19 12"/>',
    leaves: '<path d="M-12 120 120-12M20 88C0 67 16 52 38 70c15 21-2 33-18 18Zm29-29C29 38 45 23 67 41c15 21-2 33-18 18Zm-14 14c22 0 36 12 30 31-23 5-35-7-30-31Zm29-29c22 0 36 12 30 31-23 5-35-7-30-31Z"/>',
    runes: '<circle cx="60" cy="60" r="36"/><circle cx="60" cy="60" r="27"/><path d="m60 18 36 62H24Zm0 84L24 40h72ZM60 5v9m0 92v9M5 60h9m92 0h9"/>',
    scales: '<path d="M0 0q30 0 30 30Q30 0 60 0q30 0 30 30Q90 0 120 0M-30 30q30 0 30 30 0-30 30-30t30 30q0-30 30-30t30 30q0-30 30-30M0 60q30 0 30 30 0-30 30-30t30 30q0-30 30-30M-30 90q30 0 30 30 0-30 30-30t30 30q0-30 30-30t30 30q0-30 30-30"/>',
    honeycomb: '<path d="m30 8 26 15v30L30 68 4 53V23Zm60 60 26 15v30l-26 15-26-15V83Zm0-120 26 15v30L90 8 64-7v-30Z"/><circle cx="91" cy="31" r="3"/><circle cx="30" cy="94" r="2"/>',
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="${design.accentColor}" stroke-width="0.8">${motifs[design.backgroundPattern]}</svg>`
  return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundSize: '120px 120px', opacity: design.backgroundOpacity / 100 }
}
