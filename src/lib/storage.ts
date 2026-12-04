const PREFIX = 'teum:'
export type StorageValues = Record<string, unknown>
export type StorageChanges = Record<string, unknown | undefined>
export const isExtension = () => typeof chrome !== 'undefined' && !!chrome.storage?.local
function parse(value: string | null): unknown {
  if (value === null) return undefined
  try { return JSON.parse(value) as unknown } catch { return undefined }
}
export const storage = {
  async getAll(): Promise<StorageValues> {
    if (isExtension()) {
      const data = await chrome.storage.local.get(null)
      return Object.fromEntries(Object.entries(data).filter(([key]) => key.startsWith(PREFIX)).map(([key, value]) => [key.slice(PREFIX.length), value]))
    }
    const data: StorageValues = {}
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)
      if (key?.startsWith(PREFIX)) data[key.slice(PREFIX.length)] = parse(localStorage.getItem(key))
    }
    return data
  },
  async get<T>(key: string): Promise<T | undefined> {
    if (isExtension()) return (await chrome.storage.local.get(PREFIX + key))[PREFIX + key] as T | undefined
    return parse(localStorage.getItem(PREFIX + key)) as T | undefined
  },
  async set(key: string, value: unknown): Promise<void> {
    if (isExtension()) await chrome.storage.local.set({ [PREFIX + key]: value })
    else localStorage.setItem(PREFIX + key, JSON.stringify(value))
  },
  async remove(key: string): Promise<void> {
    if (isExtension()) await chrome.storage.local.remove(PREFIX + key)
    else localStorage.removeItem(PREFIX + key)
  },
  subscribe(listener: (changes: StorageChanges) => void): () => void {
    if (isExtension()) {
      const handler = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
        if (area !== 'local') return
        const relevant = Object.fromEntries(Object.entries(changes).filter(([key]) => key.startsWith(PREFIX)).map(([key, change]) => [key.slice(PREFIX.length), change.newValue]))
        if (Object.keys(relevant).length) listener(relevant)
      }
      chrome.storage.onChanged.addListener(handler)
      return () => chrome.storage.onChanged.removeListener(handler)
    }
    const handler = (event: StorageEvent) => {
      if (event.storageArea === localStorage && event.key?.startsWith(PREFIX)) listener({ [event.key.slice(PREFIX.length)]: parse(event.newValue) })
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  },
}
