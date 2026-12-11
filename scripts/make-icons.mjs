// Genera iconos PNG (fondo oscuro + "E" dorada) sin dependencias.
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }

function icon(size, file) {
  const bg = [10, 11, 13], fg = [229, 169, 60]
  const px = Buffer.alloc(size * (size * 3 + 1))
  const u = size / 100
  const rects = [[34, 26, 12, 48], [34, 26, 34, 11], [34, 44.5, 27, 11], [34, 63, 34, 11]]
  for (let y = 0; y < size; y++) {
    px[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const on = rects.some(([rx, ry, rw, rh]) => x >= rx * u && x < (rx + rw) * u && y >= ry * u && y < (ry + rh) * u)
      const c = on ? fg : bg
      const o = y * (size * 3 + 1) + 1 + x * 3
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(px)), chunk('IEND', Buffer.alloc(0))]))
}
icon(180, 'public/apple-touch-icon.png')
icon(192, 'public/icon-192.png')
icon(512, 'public/icon-512.png')
console.log('icons ok')
