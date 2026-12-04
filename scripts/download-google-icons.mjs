import { JSDOM } from 'jsdom'
import { mkdirSync, writeFileSync } from 'node:fs'

// Bundle official product icons so opening the launcher makes no image requests.
const source = 'https://about.google/products/'
const products = {
  search: 'Search', maps: 'Google Maps', youtube: 'YouTube', gemini: 'Gemini', gmail: 'Gmail',
  drive: 'Google Drive', calendar: 'Google Calendar', photos: 'Google Photos', meet: 'Google Meet',
  chat: 'Google Chat', contacts: 'Contacts', docs: 'Google Docs', sheets: 'Google Sheets',
  slides: 'Google Slides', translate: 'Google Translate', keep: 'Google Keep', tasks: 'Google Tasks',
  news: 'Google News', forms: 'Google Forms', classroom: 'Google Classroom', notebook: 'Gemini Notebook',
  one: 'Google One', play: 'Google Play', books: 'Google Play Books', music: 'YouTube Music',
  shopping: 'Shopping', flights: 'Flights', travel: 'Travel', finance: 'Finance', earth: 'Google Earth', arts: 'Google Arts & Culture',
}
const response = await fetch(source, { signal: AbortSignal.timeout(15000) })
if (!response.ok) throw new Error('Unable to read the official product catalog')
const document = new JSDOM(await response.text()).window.document
const links = Array.from(document.querySelectorAll('a')).map(link => ({
  name: link.textContent.trim().replace(/\s+/g, ' '), image: link.querySelector('img')?.getAttribute('src'),
}))
mkdirSync('public/google', { recursive: true })
const icons = {}
const attribution = []
const entries = Object.entries(products)
for (let start = 0; start < entries.length; start += 6) {
  await Promise.all(entries.slice(start, start + 6).map(async ([id, name]) => {
    const image = links.find(link => link.name === name && link.image?.includes('=s48'))?.image
    if (!image || new URL(image).hostname !== 'www.gstatic.com') throw new Error(`Missing official icon for ${name}`)
    const response = await fetch(image, { signal: AbortSignal.timeout(15000) })
    const mime = response.headers.get('content-type')?.split(';')[0]
    const extension = mime === 'image/webp' ? 'webp' : mime === 'image/png' ? 'png' : null
    if (!response.ok || !extension) throw new Error(`Invalid icon response for ${name}`)
    const bytes = Buffer.from(await response.arrayBuffer())
    if (bytes.length > 256 * 1024) throw new Error(`Unexpected icon size for ${name}`)
    const file = `google/${id}.${extension}`
    writeFileSync(`public/${file}`, bytes)
    icons[id] = file
    attribution.push({ product: name, file, source: image })
  }))
}
const ordered = Object.fromEntries(Object.keys(products).map(id => [id, icons[id]]))
writeFileSync('src/lib/googleIcons.ts', `// Official product icons bundled locally. See public/google/SOURCES.json.\nexport const GOOGLE_ICONS = ${JSON.stringify(ordered, null, 2)} as const\n`)
writeFileSync('public/google/SOURCES.json', JSON.stringify({ catalog: source, notice: 'Google product names and logos belong to Google LLC. These icons identify links to their corresponding services.', icons: attribution.sort((a, b) => a.file.localeCompare(b.file)) }, null, 2) + '\n')
console.log(`Bundled ${Object.keys(icons).length} official Google product icons.`)
