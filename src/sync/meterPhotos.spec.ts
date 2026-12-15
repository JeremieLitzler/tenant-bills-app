import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, unknown>())
vi.mock('@/sync/localDb', () => ({
  PHOTO_STORE: 'meter-photos',
  request: async (value: unknown) => value,
  withStore: async (_name: string, run: (s: unknown) => Promise<unknown>) =>
    run({
      put: (entry: { key: string }) => store.set(entry.key, entry),
      get: (key: string) => store.get(key),
    }),
}))
vi.mock('@/lib/resizeImage', () => ({
  resizeToJpeg: async () =>
    new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1])], { type: 'image/jpeg' }),
}))

import { loadMeterPhotos, saveMeterPhoto } from './meterPhotos'

const PROXY = '/.netlify/functions/github-api-proxy'
const PUT_BODY = (call: unknown[]) => JSON.parse(String((call[1] as RequestInit).body))

beforeEach(() => store.clear())
afterEach(() => vi.unstubAllGlobals())

describe('saveMeterPhoto', () => {
  it('commits the resized picture under period-attachments/<period>/<meter>.jpg', async () => {
    const fetchStub = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'PUT' ? Response.json({}) : Response.json([], { status: 404 }),
    )
    vi.stubGlobal('fetch', fetchStub)

    await saveMeterPhoto('2026-2027', 'electricity', new File(['x'], 'photo.png'))

    const put = fetchStub.mock.calls.find(([, init]) => init?.method === 'PUT') as unknown[]
    expect(PUT_BODY(put)).toEqual({
      path: 'period-attachments/2026-2027/electricity.jpg',
      message: 'data(2026-2027): electricity meter picture',
      content: btoa(String.fromCharCode(0xff, 0xd8, 0xff, 1)),
    })
  })

  it('replaces the file of the meter: the PUT carries the SHA found in the folder', async () => {
    const fetchStub = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'PUT'
        ? Response.json({})
        : Response.json([
            { name: 'softened-water.jpg', sha: 'other' },
            { name: 'electricity.jpg', sha: 'old' },
          ]),
    )
    vi.stubGlobal('fetch', fetchStub)

    await saveMeterPhoto('2026-2027', 'electricity', new File(['x'], 'photo.png'))

    expect(fetchStub.mock.calls[0][0]).toBe(`${PROXY}?path=period-attachments/2026-2027`)
    expect(PUT_BODY(fetchStub.mock.calls[1] as unknown[]).sha).toBe('old')
  })

  it('throws when the upload fails, caching nothing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))

    await expect(
      saveMeterPhoto('2026-2027', 'electricity', new File(['x'], 'photo.png')),
    ).rejects.toThrow()
    expect(store.size).toBe(0)
  })
})

describe('loadMeterPhotos', () => {
  const jpeg = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' })

  it('reads each meter picture from the data repo and keeps a copy', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('electricity.jpg') ? new Response(jpeg()) : new Response('', { status: 404 }),
      ),
    )

    const photos = await loadMeterPhotos('2026-2027')

    expect(Object.keys(photos)).toEqual(['electricity'])
    expect([...store.keys()]).toEqual(['2026-2027/electricity'])
  })

  it('falls back to the copy on this device when offline', async () => {
    store.set('2026-2027/softened-water', { key: '2026-2027/softened-water', blob: jpeg() })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))

    const photos = await loadMeterPhotos('2026-2027')

    expect(Object.keys(photos)).toEqual(['softened-water'])
  })
})
