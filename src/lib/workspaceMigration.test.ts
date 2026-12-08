/// <reference types="node" />
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { webcrypto } from 'node:crypto'
import { migrateLegacyDDays } from './workspaceMigration'
import { isCalendarEvent } from './calendar'
import type { StorageValues } from './storage'

const legacy = { id: 'trip', title: '여행', date: '2026-12-25', updatedAt: 100 }
function storeFixture() {
  const values: StorageValues = { 'dday:trip': legacy, 'note:keep': { body: '메모 보존' } }
  return {
    values,
    getAll: async () => ({ ...values }),
    get: async <T>(key: string) => values[key] as T | undefined,
    set: vi.fn(async (key: string, value: unknown) => { values[key] = value }),
    remove: vi.fn(async (key: string) => { delete values[key] }),
  }
}
beforeEach(() => vi.stubGlobal('crypto', webcrypto))
afterEach(() => vi.unstubAllGlobals())

describe('standalone D-day migration', () => {
  it('moves valid D-days to checked all-day events once, preserving other data and invalid originals', async () => {
    const store = storeFixture()
    store.values['dday:bad'] = { ...legacy, id: 'bad', date: '2026-02-30' }
    store.values['dday:mismatched'] = legacy
    store.values['event:trip'] = { unrelated: true }
    const migrated = await migrateLegacyDDays(store)
    const event = Object.values(migrated).find(isCalendarEvent)
    expect(event).toMatchObject({ title: legacy.title, date: legacy.date, updatedAt: 100, showDDay: true, startTime: null, endTime: null })
    expect(migrated['dday:trip']).toBeUndefined()
    expect(migrated['note:keep']).toEqual({ body: '메모 보존' })
    expect(migrated['event:trip']).toEqual({ unrelated: true })
    expect(migrated['dday:bad']).toBeDefined()
    expect(migrated['dday:mismatched']).toBeDefined()
    expect(await migrateLegacyDDays(store)).toEqual(migrated)
    expect(store.set).toHaveBeenCalledTimes(1)
  })
  it('retains the source if the calendar write fails', async () => {
    const store = storeFixture()
    store.set.mockRejectedValueOnce(new Error('quota'))
    await expect(migrateLegacyDDays(store)).rejects.toThrow('quota')
    expect(store.values['dday:trip']).toEqual(legacy)
    expect(store.remove).not.toHaveBeenCalled()
    expect(Object.values(await migrateLegacyDDays(store)).filter(isCalendarEvent)).toHaveLength(1)
  })
  it('retries cleanup without duplicating or overwriting the migrated calendar event', async () => {
    const store = storeFixture()
    store.remove.mockRejectedValueOnce(new Error('cleanup failed'))
    await expect(migrateLegacyDDays(store)).rejects.toThrow('cleanup failed')
    const event = Object.values(store.values).find(isCalendarEvent)!
    store.values[`event:${event.id}`] = { ...event, title: '수정한 일정', showDDay: false }
    const migrated = await migrateLegacyDDays(store)
    expect(Object.values(migrated).filter(isCalendarEvent)).toHaveLength(1)
    expect(migrated[`event:${event.id}`]).toMatchObject({ title: '수정한 일정', showDDay: false })
    expect(migrated['dday:trip']).toBeUndefined()
    expect(store.set).toHaveBeenCalledTimes(1)
  })
})
