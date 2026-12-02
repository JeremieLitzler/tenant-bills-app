// Generates the PWA icons in public/ from src/assets/app-icon.svg: `node scripts/generate-icons.mjs`.
// The maskable icon is the brand colour edge to edge with the artwork in the 80% safe zone.
import { readFileSync } from 'node:fs'

import sharp from 'sharp'

const BRAND = '#115E59'
const svg = readFileSync(new URL('../src/assets/app-icon.svg', import.meta.url))
const out = (name) => new URL(`../public/${name}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

for (const size of [192, 512]) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(out(`pwa-${size}x${size}.png`))
}

const artwork = await sharp(svg, { density: 384 }).resize(410, 410).png().toBuffer()
await sharp({ create: { width: 512, height: 512, channels: 4, background: BRAND } })
  .composite([{ input: artwork, gravity: 'center' }])
  .png()
  .toFile(out('pwa-maskable-512x512.png'))
