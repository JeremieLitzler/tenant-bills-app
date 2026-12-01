import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loadPeriodIdsWithCopy } from '@/sync/loadPeriodList'
import { addPeriodId, readPeriodIds } from '@/sync/periodListCopy'

const proxy = (status: number, body: unknown = {}) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(body, { status })),
  )
const folder = (...ids: string[]) =>
  ids.map((id) => ({ name: `${id}.json`, type: 'file', sha: `sha-${id}` }))

beforeEach(() => {
  indexedDB = new IDBFactory()
})

describe('loadPeriodIdsWithCopy', () => {
  it('returns the remote list and remembers it as the copy', async () => {
    proxy(200, folder('2025-2026', '2026-2027'))

    expect(await loadPeriodIdsWithCopy()).toEqual({
      ids: ['2025-2026', '2026-2027'],
      fromCopy: false,
    })
    expect(await readPeriodIds()).toEqual(['2025-2026', '2026-2027'])
  })

  it('replaces the copy with the latest remote list', async () => {
    proxy(200, folder('2025-2026', '2026-2027'))
    await loadPeriodIdsWithCopy()
    proxy(200, folder('2026-2027'))
    await loadPeriodIdsWithCopy()

    expect(await readPeriodIds()).toEqual(['2026-2027'])
  })

  it.each([
    [
      'a network failure',
      () =>
        vi.stubGlobal(
          'fetch',
          vi.fn(() => Promise.reject(new TypeError('offline'))),
        ),
    ],
    ['a 5xx', () => proxy(502)],
  ])('shows the last copy on %s', async (_name, fail) => {
    proxy(200, folder('2026-2027'))
    await loadPeriodIdsWithCopy()
    fail()

    expect(await loadPeriodIdsWithCopy()).toEqual({ ids: ['2026-2027'], fromCopy: true })
  })

  // A request that never answers, rejected only when its signal aborts.
  const hang = () =>
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) =>
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)),
          ),
      ),
    )

  it('shows the last copy when the request is aborted', async () => {
    proxy(200, folder('2026-2027'))
    await loadPeriodIdsWithCopy()
    hang()
    const controller = new AbortController()

    const loading = loadPeriodIdsWithCopy(controller.signal)
    controller.abort()

    expect(await loading).toEqual({ ids: ['2026-2027'], fromCopy: true })
  })

  it('throws when the request is aborted and there is no copy yet', async () => {
    hang()
    const controller = new AbortController()

    const loading = loadPeriodIdsWithCopy(controller.signal)
    controller.abort()

    await expect(loading).rejects.toThrow()
  })

  it('throws when the remote cannot be read and there is no copy yet', async () => {
    proxy(502)
    await expect(loadPeriodIdsWithCopy()).rejects.toThrow()
  })

  it('throws on a 401 even with a copy', async () => {
    proxy(200, folder('2026-2027'))
    await loadPeriodIdsWithCopy()
    proxy(401)
    await expect(loadPeriodIdsWithCopy()).rejects.toThrow()
  })
})

describe('addPeriodId', () => {
  it('adds a new period to the copy, sorted, once', async () => {
    proxy(200, folder('2025-2026', '2027-2028'))
    await loadPeriodIdsWithCopy()

    await addPeriodId('2026-2027')
    await addPeriodId('2026-2027')

    expect(await readPeriodIds()).toEqual(['2025-2026', '2026-2027', '2027-2028'])
  })

  it('caches nothing before the first load', async () => {
    await addPeriodId('2026-2027')
    expect(await readPeriodIds()).toBeUndefined()
  })
})
