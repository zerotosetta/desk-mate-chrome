import { describe, expect, it } from 'vitest'
import { DAILY_HANJA, hanjaDictionaryUrl } from '../data/hanja'
import { dailyHanja } from './hanja'

describe('daily hanja', () => {
  it('bundles distinct characters with matching words and traceable dictionary entries', () => {
    expect(DAILY_HANJA).toHaveLength(30)
    expect(new Set(DAILY_HANJA.map(item => item.character)).size).toBe(30)
    for (const item of DAILY_HANJA) {
      expect(item.character).toMatch(/^\p{Script=Han}$/u)
      expect(item.meaning.trim()).toBeTruthy()
      expect(item.reading).toMatch(/^[가-힣]$/u)
      expect(item.example.hanja).toContain(item.character)
      expect(item.example.meaning.trim()).toBeTruthy()
      expect(new URL(hanjaDictionaryUrl(item.example)).hostname).toBe('krdict.korean.go.kr')
    }
  })
  it('keeps the same character throughout a local day and rolls at midnight', () => {
    expect(dailyHanja(new Date(2026, 11, 4))).toBe(dailyHanja(new Date(2026, 11, 4, 23, 59, 59, 999)))
    expect(dailyHanja(new Date(2026, 11, 5))).not.toBe(dailyHanja(new Date(2026, 11, 4, 23, 59, 59)))
  })
  it('covers all 30 characters across a year boundary and handles older or invalid dates', () => {
    const seen = Array.from({ length: 30 }, (_, index) => dailyHanja(new Date(2026, 11, 4 + index)).character)
    expect(new Set(seen).size).toBe(30)
    expect(dailyHanja(new Date(2026, 11, 34))).toBe(dailyHanja(new Date(2026, 11, 4)))
    expect(dailyHanja(new Date(2026, 11, 3))).toBe(DAILY_HANJA.at(-1))
    expect(dailyHanja(new Date('invalid'))).toBe(DAILY_HANJA[0])
  })
})
