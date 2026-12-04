import { describe, expect, it } from 'vitest'
import { KOREAN_PROVERBS, WORLD_QUOTES } from '../data/wisdom'
import { DAILY_WISDOM, dailyWisdom } from './wisdom'

describe('daily sayings', () => {
  it('provides a complete alternating cycle with traceable quotes', () => {
    expect(WORLD_QUOTES.length).toBeGreaterThanOrEqual(30)
    expect(KOREAN_PROVERBS).toHaveLength(WORLD_QUOTES.length)
    expect(new Set(DAILY_WISDOM.map(item => item.id)).size).toBe(DAILY_WISDOM.length)
    expect(new Set(DAILY_WISDOM.map(item => item.text)).size).toBe(DAILY_WISDOM.length)
    for (const quote of WORLD_QUOTES) {
      expect(quote.original?.trim()).toBeTruthy()
      expect(quote.author.trim()).toBeTruthy()
      expect(quote.source.trim()).toBeTruthy()
      expect(new URL(quote.sourceUrl!).protocol).toBe('https:')
    }
  })

  it('keeps the saying all day and changes exactly at local midnight', () => {
    expect(dailyWisdom(new Date(2026, 11, 4, 0))).toBe(dailyWisdom(new Date(2026, 11, 4, 23, 59, 59, 999)))
    expect(dailyWisdom(new Date(2026, 11, 4, 23, 59, 59)).kind).toBe('quote')
    expect(dailyWisdom(new Date(2026, 11, 5, 0)).kind).toBe('proverb')
    expect(dailyWisdom(new Date(2026, 11, 6, 0)).kind).toBe('quote')
  })

  it('shows every item once per cycle across month/year boundaries and handles older dates', () => {
    const start = new Date(2026, 11, 4)
    const seen = Array.from({ length: DAILY_WISDOM.length }, (_, day) => dailyWisdom(new Date(2026, 11, 4 + day)))
    expect(new Set(seen.map(item => item.id)).size).toBe(DAILY_WISDOM.length)
    seen.forEach((item, i) => expect(item.kind).toBe(i % 2 === 0 ? 'quote' : 'proverb'))
    expect(dailyWisdom(new Date(2026, 11, 4 + DAILY_WISDOM.length))).toBe(dailyWisdom(start))
    expect(dailyWisdom(new Date(2026, 11, 3))).toBe(DAILY_WISDOM.at(-1))
    expect(dailyWisdom(new Date('invalid'))).toBe(DAILY_WISDOM[0])
  })
})
