import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const output = fileURLToPath(new URL('../public/icons/', import.meta.url))
mkdirSync(output, { recursive: true })
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="19" fill="#4e6047"/><path d="M19 49V28a13 13 0 0 1 26 0v21" fill="#eeeee0"/><path d="M28 49V28a4 4 0 0 1 8 0v21" fill="#4e6047"/><circle cx="43" cy="16" r="6" fill="#c8d4ae"/></svg>'
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg)
const crcTable = Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value & 1) ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})
function chunk(type, data) {
  const name = Buffer.from(type)
  let crc = 0xffffffff
  for (const byte of Buffer.concat([name, data])) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8)
  const result = Buffer.alloc(data.length + 12)
  result.writeUInt32BE(data.length, 0)
  name.copy(result, 4)
  data.copy(result, 8)
  result.writeUInt32BE((crc ^ 0xffffffff) >>> 0, data.length + 8)
  return result
}
function pixel(x, y) {
  if (x < 0 || y < 0 || x >= 64 || y >= 64) return [0, 0, 0, 0]
  const dx = Math.max(19 - x, 0, x - 45)
  const dy = Math.max(19 - y, 0, y - 45)
  if (dx * dx + dy * dy > 19 * 19) return [0, 0, 0, 0]
  let color = [78, 96, 71, 255]
  if ((x >= 19 && x <= 45 && y >= 28 && y <= 49) || (y <= 28 && (x - 32) ** 2 + (y - 28) ** 2 <= 169)) color = [238, 238, 224, 255]
  if ((x >= 28 && x <= 36 && y >= 28 && y <= 49) || (y <= 28 && (x - 32) ** 2 + (y - 28) ** 2 <= 16)) color = [78, 96, 71, 255]
  if ((x - 43) ** 2 + (y - 16) ** 2 <= 36) color = [200, 212, 174, 255]
  return color
}
for (const size of [16, 32, 48, 128]) {
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const color = [0, 0, 0, 0]
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const padding = size === 128 ? 16 : 0
      const artworkSize = size - padding * 2
      const sample = pixel((x - padding + (sx + 0.5) / 4) * 64 / artworkSize, (y - padding + (sy + 0.5) / 4) * 64 / artworkSize)
      for (let component = 0; component < 4; component++) color[component] += sample[component] / 16
    }
    color.forEach((component, index) => { raw[y * (size * 4 + 1) + 1 + x * 4 + index] = Math.round(component) })
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
  writeFileSync(`${output}/icon-${size}.png`, png)
}
console.log('Generated local extension icons (16, 32, 48, 128).')
