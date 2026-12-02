import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  buildEvent,
  CONTEXT,
  expectResponse,
  setCookies,
} from '../../../tests/helpers/netlify-event'
import { handler } from './github-data-check'

const ACCESS_TOKEN = 'gho_session_access_token_value'
const REPO_URL = 'https://api.github.com/repos/JeremieLitzler/tenant-bills-data'
const BRANCH_URL = `${REPO_URL}/branches/develop`

function getEvent(cookie: string | null = `gh_token=${ACCESS_TOKEN}`) {
  return buildEvent({ httpMethod: 'GET', headers: cookie ? { cookie } : {} })
}

// Answers each GitHub URL with its status; any other URL is a test mistake.
function stubGithub(statuses: Record<string, number>) {
  const fetchStub = vi.fn(async (url: string) => {
    const status = statuses[url]
    if (status === undefined) throw new Error(`unexpected call ${url}`)
    return Response.json({}, { status })
  })
  vi.stubGlobal('fetch', fetchStub)
  return fetchStub
}

async function answer(cookie?: string | null) {
  return expectResponse(await handler(getEvent(cookie), CONTEXT))
}

beforeEach(() => {
  vi.stubEnv('DATA_REPO', ' JeremieLitzler/tenant-bills-data\n')
  vi.stubEnv('DATA_BRANCH', ' develop\n')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('github-data-check', () => {
  it('answers 401 without the cookie, and never calls GitHub', async () => {
    const fetchStub = stubGithub({})

    expect((await answer(null)).statusCode).toBe(401)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('refuses any method but GET', async () => {
    const response = expectResponse(
      await handler(
        buildEvent({ httpMethod: 'PUT', headers: { cookie: `gh_token=${ACCESS_TOKEN}` } }),
        CONTEXT,
      ),
    )

    expect(response.statusCode).toBe(405)
  })

  it.each(['DATA_REPO', 'DATA_BRANCH'])(
    'answers 500 misconfigured when %s is missing',
    async (name) => {
      vi.stubEnv(name, '')
      const fetchStub = stubGithub({})

      const response = await answer()

      expect(response.statusCode).toBe(500)
      expect(JSON.parse(response.body ?? '')).toEqual({ error: 'misconfigured' })
      expect(fetchStub).not.toHaveBeenCalled()
    },
  )

  it.each(['nodash', 'a/b/c', '/data', 'owner/'])(
    'answers 500 misconfigured when DATA_REPO is malformed (%s), and never calls GitHub',
    async (repository) => {
      vi.stubEnv('DATA_REPO', repository)
      const fetchStub = stubGithub({})

      const response = await answer()

      expect(response.statusCode).toBe(500)
      expect(JSON.parse(response.body ?? '')).toEqual({ error: 'misconfigured' })
      expect(fetchStub).not.toHaveBeenCalled()
    },
  )

  it('answers the repo cause when the repo is missing or not visible, without checking the branch', async () => {
    const fetchStub = stubGithub({ [REPO_URL]: 404 })

    const response = await answer()

    expect(response.statusCode).toBe(200)
    expect(JSON.parse(response.body ?? '')).toEqual({ cause: 'repo' })
    expect(fetchStub).toHaveBeenCalledTimes(1)
  })

  it('answers the branch cause when the repo exists and the branch does not', async () => {
    stubGithub({ [REPO_URL]: 200, [BRANCH_URL]: 404 })

    expect(JSON.parse((await answer()).body ?? '')).toEqual({ cause: 'branch' })
  })

  it('answers a null cause when the repo and the branch both exist', async () => {
    stubGithub({ [REPO_URL]: 200, [BRANCH_URL]: 200 })

    expect(JSON.parse((await answer()).body ?? '')).toEqual({ cause: null })
  })

  it('sends the cookie token, and nothing the client names, to GitHub', async () => {
    const fetchStub = stubGithub({ [REPO_URL]: 200, [BRANCH_URL]: 200 })

    await handler(
      buildEvent({
        httpMethod: 'GET',
        headers: { cookie: `gh_token=${ACCESS_TOKEN}` },
        queryStringParameters: { owner: 'someone', repo: 'else', branch: 'main' },
      }),
      CONTEXT,
    )

    const urls = fetchStub.mock.calls.map(([url]) => url)
    expect(urls).toEqual([REPO_URL, BRANCH_URL])
    const [, init] = fetchStub.mock.calls[0] as unknown as [string, RequestInit]
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${ACCESS_TOKEN}`)
  })

  it('answers 401 and clears the dead token cookie when GitHub rejects the token', async () => {
    stubGithub({ [REPO_URL]: 401 })

    const response = await answer()

    expect(response.statusCode).toBe(401)
    expect(setCookies(response).join(';')).toContain('gh_token=;')
  })

  it.each([500, 403])('answers 502 when GitHub answers %s', async (status) => {
    stubGithub({ [REPO_URL]: status })

    expect((await answer()).statusCode).toBe(502)
  })

  it('answers 502 when GitHub cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('offline'))),
    )

    expect((await answer()).statusCode).toBe(502)
  })
})
