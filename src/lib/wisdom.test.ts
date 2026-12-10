import { describe, expect, it } from 'vitest'
import { interleaveWisdom, KOREAN_PROVERBS, WORLD_PROVERBS, WORLD_QUOTES } from '../data/wisdom'
import { DAILY_WISDOM, dailyWisdom, savedWisdom, WISDOM_BOOKMARK_PREFIX } from './wisdom'

describe('daily sayings', () => {
  it('restores only known bookmark IDs with valid timestamps in newest-first order', () => {
    const [first, second, third] = DAILY_WISDOM
    const values = {
      [WISDOM_BOOKMARK_PREFIX + first!.id]: 100,
      [WISDOM_BOOKMARK_PREFIX + second!.id]: 200,
      [WISDOM_BOOKMARK_PREFIX + third!.id]: 0,
      [WISDOM_BOOKMARK_PREFIX + DAILY_WISDOM[3]!.id]: -1,
      [WISDOM_BOOKMARK_PREFIX + DAILY_WISDOM[4]!.id]: Infinity,
      [WISDOM_BOOKMARK_PREFIX + DAILY_WISDOM[5]!.id]: '300',
      [WISDOM_BOOKMARK_PREFIX + 'unknown']: 500,
      ['bookmark:' + DAILY_WISDOM[6]!.id]: 600,
    }
    expect(savedWisdom(values).map(item => item.wisdom.id)).toEqual([second!.id, first!.id, third!.id])
    expect(savedWisdom(values)[0]!.wisdom).toBe(second)
  })
  it('provides a complete alternating cycle with traceable quotes', () => {
    expect(WORLD_QUOTES).toHaveLength(365)
    expect(WORLD_PROVERBS).toHaveLength(365)
    expect(DAILY_WISDOM).toHaveLength(730)
    expect(KOREAN_PROVERBS).toHaveLength(30)
    expect(WORLD_PROVERBS.filter(item => item.author === '한국 속담')).toHaveLength(120)
    expect(new Set(WORLD_QUOTES.map(item => item.author)).size).toBeGreaterThanOrEqual(20)
    expect(new Set(WORLD_PROVERBS.map(item => item.author)).size).toBe(9)
    expect(new Set(DAILY_WISDOM.map(item => item.id)).size).toBe(DAILY_WISDOM.length)
    expect(new Set(DAILY_WISDOM.map(item => item.text)).size).toBe(DAILY_WISDOM.length)
    for (const quote of [...WORLD_QUOTES, ...WORLD_PROVERBS.filter(item => item.author !== '한국 속담')]) {
      expect(quote.original?.trim()).toBeTruthy()
      expect(quote.author.trim()).toBeTruthy()
      expect(quote.source.trim()).toBeTruthy()
      expect(new URL(quote.sourceUrl!).protocol).toBe('https:')
    }
  })

  it('spreads authors and language traditions through the entire enlarged cycle', () => {
    expect(WORLD_QUOTES[0]!.id).toBe('confucius-learning')
    expect(WORLD_PROVERBS[0]!.id).toBe('proverb-first-step')
    for (let start = 0; start < 350; start += 30) {
      expect(new Set(WORLD_QUOTES.slice(start, start + 30).map(item => item.author)).size).toBeGreaterThanOrEqual(8)
      expect(new Set(WORLD_PROVERBS.slice(start, start + 30).map(item => item.author)).size).toBeGreaterThanOrEqual(6)
    }
  })

  it('keeps all entries when collections have different lengths, including empty collections', () => {
    const [first, second, third] = WORLD_QUOTES
    const [proverb] = WORLD_PROVERBS
    expect(interleaveWisdom([first!, second!, third!], [proverb!])).toEqual([first, proverb, second, third])
    expect(interleaveWisdom([], [first!])).toEqual([first])
    expect(interleaveWisdom()).toEqual([])
  })

  it('preserves bookmarks from the original collection alongside newly added sayings', () => {
    const ids = ['confucius-learning', 'tagore-movement', 'proverb-first-step', 'proverb-sincerity', 'bronte-free-will', 'proverb-da-flowers']
    const values = Object.fromEntries(ids.map((id, index) => [WISDOM_BOOKMARK_PREFIX + id, index]))
    expect(savedWisdom(values).map(item => item.wisdom.id)).toEqual([...ids].reverse())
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
