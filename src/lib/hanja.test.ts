import { describe, expect, it } from 'vitest'
import { DAILY_HANJA, hanjaDictionaryUrl } from '../data/hanja'
import { dailyHanja } from './hanja'

describe('daily hanja', () => {
  it('bundles common characters with matching words and dictionary links', () => {
    expect(DAILY_HANJA).toHaveLength(180)
    expect(new Set(DAILY_HANJA.map(item => item.character)).size).toBe(180)
    for (const item of DAILY_HANJA) {
      expect(item.character).toMatch(/^\p{Script=Han}$/u)
      expect(item.meaning.trim()).toBeTruthy()
      expect(item.reading).toMatch(/^[가-힣]$/u)
      expect(item.description.trim()).toBeTruthy()
      expect(item.example.word.trim()).toBeTruthy()
      expect(item.example.hanja).toContain(item.character)
      expect(item.example.meaning.trim()).toBeTruthy()
      const url = new URL(hanjaDictionaryUrl(item.example))
      expect(url.hostname).toBe('krdict.korean.go.kr')
      expect(url.protocol).toBe('https:')
      if (item.example.dictionaryId) {
        expect(url.searchParams.get('ParaWordNo')).toBe(String(item.example.dictionaryId))
      } else {
        expect(url.pathname).toBe('/kor/dicMarinerSearch/search')
        expect(url.searchParams.get('mainSearchWord')).toBe(item.example.word)
      }
    }
  })
  it('keeps the same character throughout a local day and rolls at midnight', () => {
    expect(dailyHanja(new Date(2026, 11, 4))).toBe(dailyHanja(new Date(2026, 11, 4, 23, 59, 59, 999)))
    expect(dailyHanja(new Date(2026, 11, 5))).not.toBe(dailyHanja(new Date(2026, 11, 4, 23, 59, 59)))
  })
  it('covers all 180 characters across a year boundary and handles older or invalid dates', () => {
    const seen = Array.from({ length: DAILY_HANJA.length }, (_, index) => dailyHanja(new Date(2026, 11, 4 + index)).character)
    expect(new Set(seen).size).toBe(DAILY_HANJA.length)
    expect(dailyHanja(new Date(2026, 11, 4 + DAILY_HANJA.length))).toBe(dailyHanja(new Date(2026, 11, 4)))
    expect(dailyHanja(new Date(2026, 11, 3))).toBe(DAILY_HANJA.at(-1))
    expect(dailyHanja(new Date('invalid'))).toBe(DAILY_HANJA[0])
  })
})
