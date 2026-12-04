import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

// A data texture, not artwork: R/G encode inward refraction, B the clear rim.
// Rounded-rectangle normals keep the lens continuous around all four corners.
const width = 252
const height = 282
const radius = 26
const bevel = 22
const resolution = 2
const imageWidth = width * resolution
const imageHeight = height * resolution
const stride = imageWidth * 4 + 1
const pixels = Buffer.alloc(stride * imageHeight)

for (let y = 0; y < imageHeight; y++) {
  for (let x = 0; x < imageWidth; x++) {
    const px = (x + 0.5) / resolution - width / 2
    const py = (y + 0.5) / resolution - height / 2
    const qx = Math.abs(px) - (width / 2 - radius)
    const qy = Math.abs(py) - (height / 2 - radius)
    const cornerDistance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
    const insideDistance = radius - cornerDistance - Math.min(Math.max(qx, qy), 0)
    let nx = 0
    let ny = 0
    let bend = 0
    if (insideDistance >= 0 && insideDistance < bevel) {
      if (qx > 0 && qy > 0) {
        nx = Math.sign(px) * qx / cornerDistance
        ny = Math.sign(py) * qy / cornerDistance
      } else if (qx > qy) nx = Math.sign(px)
      else ny = Math.sign(py)
      // A smooth convex shoulder, with no abrupt join to the flat clear center.
      bend = (1 + Math.cos(Math.PI * insideDistance / bevel)) / 2
    }
    const offset = y * stride + 1 + x * 4
    pixels[offset] = Math.round(128 - nx * bend * 127)
    pixels[offset + 1] = Math.round(128 - ny * bend * 127)
    pixels[offset + 2] = Math.round(bend * 255)
    pixels[offset + 3] = 255
  }
}

function chunk(type, data) {
  const name = Buffer.from(type)
  const body = Buffer.concat([name, data])
  let crc = 0xffffffff
  for (const byte of body) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  const result = Buffer.alloc(data.length + 12)
  result.writeUInt32BE(data.length)
  body.copy(result, 4)
  result.writeUInt32BE((crc ^ 0xffffffff) >>> 0, result.length - 4)
  return result
}
const header = Buffer.alloc(13)
header.writeUInt32BE(imageWidth, 0)
header.writeUInt32BE(imageHeight, 4)
header[8] = 8
header[9] = 6
writeFileSync(new URL('../public/art/calendar-lens.png', import.meta.url), Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', header), chunk('IDAT', deflateSync(pixels, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]))
