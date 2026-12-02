import { afterEach, describe, expect, it, vi } from 'vitest'

import { throwWhenDataLocationIsWrong } from '@/sync/dataLocationCheck'
import { MisconfiguredError, UnauthorizedError } from '@/sync/periodsApi'

const CHECK_URL = '/.netlify/functions/github-data-check'

function stubCheck(status: number, body: unknown) {
  const fetchStub = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal('fetch', fetchStub)
  return fetchStub
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('throwWhenDataLocationIsWrong (#104)', () => {
  it('asks github-data-check, naming nothing', async () => {
    const fetchStub = stubCheck(200, { cause: null })

    await throwWhenDataLocationIsWrong()

    expect(fetchStub).toHaveBeenCalledExactlyOnceWith(CHECK_URL)
  })

  it('returns when neither the repo nor the branch is wrong', async () => {
    stubCheck(200, { cause: null })

    await expect(throwWhenDataLocationIsWrong()).resolves.toBeUndefined()
  })

  it.each(['repo', 'branch'] as const)('throws MisconfiguredError for the %s', async (cause) => {
    stubCheck(200, { cause })

    const thrown = await throwWhenDataLocationIsWrong().catch((error: unknown) => error)

    expect(thrown).toBeInstanceOf(MisconfiguredError)
    expect((thrown as MisconfiguredError).dataCause).toBe(cause)
  })

  it('throws UnauthorizedError when the check answers 401', async () => {
    stubCheck(401, { error: 'Not authenticated' })

    await expect(throwWhenDataLocationIsWrong()).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it.each([
    ['answers 502', () => stubCheck(502, { error: 'Unable to check the data repo' })],
    [
      'is unreachable',
      () =>
        vi.stubGlobal(
          'fetch',
          vi.fn(async () => Promise.reject(new TypeError('offline'))),
        ),
    ],
  ])('returns, and logs, when the check %s', async (_label, fail) => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    fail()

    await expect(throwWhenDataLocationIsWrong()).resolves.toBeUndefined()
    expect(logged).toHaveBeenCalled()
  })

  it('returns when the check answers a cause it does not know', async () => {
    stubCheck(200, { cause: 'folder' })

    await expect(throwWhenDataLocationIsWrong()).resolves.toBeUndefined()
  })
})
