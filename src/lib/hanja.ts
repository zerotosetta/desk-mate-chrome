import { DAILY_HANJA } from '../data/hanja'

const DAY_MS = 86_400_000
const EPOCH = Date.UTC(2026, 11, 4) / DAY_MS

export function dailyHanja(now: Date) {
  // Number local calendar dates without DST or UTC-midnight shifts.
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS) - EPOCH
  const index = Number.isFinite(day) ? ((day % DAILY_HANJA.length) + DAILY_HANJA.length) % DAILY_HANJA.length : 0
  return DAILY_HANJA[index]!
}
