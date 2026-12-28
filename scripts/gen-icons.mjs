// 의존성 없이 PNG 아이콘 생성 (어두운 배경 + 상승하는 막대 3개)
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
  return Buffer.concat([len, td, c])
}
function png(size) {
  const bg = [9, 9, 11], fg = [163, 230, 53]
  const raw = Buffer.alloc((size * 3 + 1) * size)
  const bars = [[0.2, 0.58], [0.42, 0.42], [0.64, 0.24]] // x, top
  const w = 0.16, bottom = 0.78, r = 0.03
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size
      let on = false
      for (const [bx, top] of bars) {
        if (u >= bx && u <= bx + w && v >= top && v <= bottom) {
          const cx = Math.min(Math.max(u, bx + r), bx + w - r)
          const cy = Math.max(v, top + r)
          on = (u - cx) ** 2 + (v - cy) ** 2 <= r * r
        }
      }
      const col = on ? fg : bg
      const o = y * (size * 3 + 1) + 1 + x * 3
      raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2]
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
writeFileSync('public/icon-192.png', png(192))
writeFileSync('public/icon-512.png', png(512))
writeFileSync('public/apple-touch-icon.png', png(180))
writeFileSync('public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#09090b"/><g fill="#a3e635"><rect x="20" y="58" width="16" height="20" rx="3"/><rect x="42" y="42" width="16" height="36" rx="3"/><rect x="64" y="24" width="16" height="54" rx="3"/></g></svg>`)
console.log('icons written')
