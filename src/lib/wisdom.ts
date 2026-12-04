import { KOREAN_PROVERBS, WORLD_QUOTES } from '../data/wisdom'

// Interleave the two equally sized collections. Keep IDs/order stable when
// correcting wording; app updates may intentionally expand the cycle.
export const DAILY_WISDOM = WORLD_QUOTES.flatMap((quote, index) => [quote, KOREAN_PROVERBS[index]!])
const DAY_MS = 86_400_000
const EPOCH = Date.UTC(2026, 11, 4) / DAY_MS

export function dailyWisdom(now: Date) {
  // Calendar components follow the user's local time zone. UTC is used only
  // for numbering those dates, so DST never creates a 23/25-hour drift.
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS) - EPOCH
  const index = Number.isFinite(day) ? ((day % DAILY_WISDOM.length) + DAILY_WISDOM.length) % DAILY_WISDOM.length : 0
  return DAILY_WISDOM[index]!
}
