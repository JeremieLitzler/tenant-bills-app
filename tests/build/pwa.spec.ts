import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const dist = (file: string) => readFileSync(new URL(`../../dist/${file}`, import.meta.url), 'utf8')

describe('the production build', () => {
  const manifest = JSON.parse(dist('manifest.webmanifest'))
  const sw = dist('sw.js')

  it('declares the installed app identity', () => {
    expect(manifest).toMatchObject({
      name: 'Factures Locataire Simplifiées',
      short_name: 'FLS App',
      display: 'standalone',
      lang: 'fr',
    })
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: '192x192' }),
        expect.objectContaining({ sizes: '512x512' }),
        expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
      ]),
    )
  })

  it('precaches the app shell', () => {
    expect(sw).toContain('"index.html"')
    expect(sw).toMatch(/"assets\/index-[\w-]+\.js"/)
  })

  it('keeps the Netlify functions out of the navigation fallback and of any runtime cache', () => {
    expect(sw).toContain(String.raw`denylist:[/^\/\.netlify\//]`)
    expect(sw.match(/registerRoute/g)).toHaveLength(1) // the navigation route; any runtime cache would add one
  })
})
