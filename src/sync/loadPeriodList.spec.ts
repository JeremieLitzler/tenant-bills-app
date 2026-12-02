import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loadPeriodIdsWithCopy } from '@/sync/loadPeriodList'
import { addPeriodId, readPeriodIds } from '@/sync/periodListCopy'
import { MisconfiguredError } from '@/sync/periodsApi'

const proxy = (status: number, body: unknown = {}) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(body, { status })),
  )
const folder = (...ids: string[]) =>
  ids.map((id) => ({ name: `${id}.json`, type: 'file', sha: `sha-${id}` }))

// The proxy answers `proxyStatus` to the periods folder; github-data-check answers `cause` (#104).
function proxyThenCheck(proxyStatus: number, body: unknown, cause: 'repo' | 'branch' | null) {
  const fetchStub = vi.fn(async (url: string) =>
    url.includes('github-data-check')
      ? Response.json({ cause })
      : Response.json(body, { status: proxyStatus }),
  )
  vi.stubGlobal('fetch', fetchStub)
  return fetchStub
}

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

describe('loadPeriodIdsWithCopy, a wrong data repo or branch (#104)', () => {
  it.each([
    ['a missing folder (404)', 404, { message: 'Not Found' }],
    ['an empty folder', 200, []],
  ])('is told apart from %s by github-data-check', async (_name, status, body) => {
    proxyThenCheck(status, body, 'repo')

    await expect(loadPeriodIdsWithCopy()).rejects.toMatchObject({
      name: 'MisconfiguredError',
      dataCause: 'repo',
    })
  })

  it('throws even with a copy, and leaves the copy as it was', async () => {
    proxy(200, folder('2026-2027'))
    await loadPeriodIdsWithCopy()
    proxyThenCheck(404, { message: 'Not Found' }, 'branch')

    await expect(loadPeriodIdsWithCopy()).rejects.toBeInstanceOf(MisconfiguredError)
    expect(await readPeriodIds()).toEqual(['2026-2027'])
  })

  it('keeps the empty list when the repo and the branch exist, and remembers it', async () => {
    proxyThenCheck(404, { message: 'Not Found' }, null)

    expect(await loadPeriodIdsWithCopy()).toEqual({ ids: [], fromCopy: false })
    expect(await readPeriodIds()).toEqual([])
  })

  it('does not ask github-data-check when the folder lists periods', async () => {
    const fetchStub = proxyThenCheck(200, folder('2026-2027'), 'repo')

    await loadPeriodIdsWithCopy()

    expect(fetchStub).toHaveBeenCalledTimes(1)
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
