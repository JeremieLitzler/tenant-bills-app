import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildEvent, CONTEXT, expectResponse } from '../../../tests/helpers/netlify-event'
import { handler } from './github-api-proxy'

const ACCESS_TOKEN = 'gho_session_access_token_value'
const BASE = 'https://api.github.com/repos/JeremieLitzler/tenant-bills-data/contents'

function stubGithub(status = 200, body: unknown = []) {
  const fetchStub = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal('fetch', fetchStub)
  return fetchStub
}

function getEvent(
  query: Record<string, string>,
  cookie: string | null = `gh_token=${ACCESS_TOKEN}`,
) {
  return buildEvent({
    httpMethod: 'GET',
    headers: cookie ? { cookie } : {},
    queryStringParameters: query,
  })
}

function putEvent(payload: Record<string, unknown>) {
  return buildEvent({
    httpMethod: 'PUT',
    headers: { cookie: `gh_token=${ACCESS_TOKEN}` },
    body: JSON.stringify(payload),
  })
}

function deleteEvent(payload: Record<string, unknown>) {
  return buildEvent({
    httpMethod: 'DELETE',
    headers: { cookie: `gh_token=${ACCESS_TOKEN}` },
    body: JSON.stringify(payload),
  })
}

function sentRequest(fetchStub: ReturnType<typeof stubGithub>) {
  const [url, init] = fetchStub.mock.calls[0] as unknown as [string, RequestInit | undefined]
  return { url, init, body: init?.body ? JSON.parse(String(init.body)) : undefined }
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

describe('github-api-proxy, authentication', () => {
  it('answers 401 without the cookie, and never calls GitHub', async () => {
    const fetchStub = stubGithub()

    const response = expectResponse(await handler(getEvent({ path: 'periods' }, null), CONTEXT))

    expect(response.statusCode).toBe(401)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('answers 401 and clears the token cookie when GitHub rejects the token', async () => {
    stubGithub(401, { message: 'Bad credentials' })

    const response = expectResponse(await handler(getEvent({ path: 'periods' }), CONTEXT))

    expect(response.statusCode).toBe(401)
    expect(
      (response.multiValueHeaders?.['Set-Cookie'] ?? []).some((cookie) =>
        String(cookie).startsWith('gh_token=; '),
      ),
    ).toBe(true)
  })

  it('never returns the token in the response', async () => {
    stubGithub(200, [{ name: '2026-2027.json' }])

    const response = expectResponse(await handler(getEvent({ path: 'periods' }), CONTEXT))

    expect(JSON.stringify(response)).not.toContain(ACCESS_TOKEN)
  })

  it('refuses any method but GET, PUT and DELETE', async () => {
    const response = expectResponse(await handler(buildEvent({ httpMethod: 'PATCH' }), CONTEXT))

    expect(response.statusCode).toBe(405)
  })
})

describe('github-api-proxy, list and get', () => {
  it('lists the periods folder of the data repo on the configured branch', async () => {
    const fetchStub = stubGithub()

    await handler(getEvent({ path: 'periods' }), CONTEXT)

    const { url, init } = sentRequest(fetchStub)
    expect(url).toBe(`${BASE}/periods?ref=develop`)
    expect((init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${ACCESS_TOKEN}`)
  })

  it('gets one period file on the configured branch', async () => {
    const fetchStub = stubGithub(200, { sha: 'abc', content: 'e30=' })

    const response = expectResponse(
      await handler(getEvent({ path: 'periods/2026-2027.json' }), CONTEXT),
    )

    expect(sentRequest(fetchStub).url).toBe(`${BASE}/periods/2026-2027.json?ref=develop`)
    expect(JSON.parse(response.body ?? '')).toEqual({ sha: 'abc', content: 'e30=' })
  })

  it('forces the branch from DATA_BRANCH even when the client sends another', async () => {
    const fetchStub = stubGithub()

    await handler(getEvent({ path: 'periods', ref: 'main', branch: 'main' }), CONTEXT)

    expect(sentRequest(fetchStub).url).toBe(`${BASE}/periods?ref=develop`)
  })

  it('refuses another repo', async () => {
    const fetchStub = stubGithub()

    const response = expectResponse(
      await handler(getEvent({ path: 'periods', owner: 'someone', repo: 'else' }), CONTEXT),
    )

    expect(response.statusCode).toBe(403)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('accepts the data repo named explicitly, case-insensitively', async () => {
    const fetchStub = stubGithub()

    await handler(
      getEvent({ path: 'periods', owner: 'jeremielitzler', repo: 'tenant-bills-data' }),
      CONTEXT,
    )

    expect(fetchStub).toHaveBeenCalledOnce()
  })

  it.each([
    'README.md',
    'periods/../README.md',
    '../periods',
    '/periods',
    'periodsX/a.json',
    'periods//a.json',
    'periods\\a.json',
    '',
  ])('refuses the path %j outside the periods folder', async (path) => {
    const fetchStub = stubGithub()

    const response = expectResponse(await handler(getEvent({ path }), CONTEXT))

    expect(response.statusCode).toBe(403)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('refuses a read with no path', async () => {
    const response = expectResponse(await handler(getEvent({}), CONTEXT))

    expect(response.statusCode).toBe(403)
  })

  it('passes GitHub 404 through', async () => {
    stubGithub(404, { message: 'Not Found' })

    const response = expectResponse(await handler(getEvent({ path: 'periods' }), CONTEXT))

    expect(response.statusCode).toBe(404)
  })

  it('answers 502 when GitHub cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')))

    const response = expectResponse(await handler(getEvent({ path: 'periods' }), CONTEXT))

    expect(response.statusCode).toBe(502)
  })
})

describe('github-api-proxy, put', () => {
  it('forwards a put with the sha, on the configured branch', async () => {
    const fetchStub = stubGithub(200, { content: { sha: 'new' } })

    await handler(
      putEvent({
        path: 'periods/2026-2027.json',
        message: 'data(2026-2027): 1 edit in settings',
        content: 'e30=',
        sha: 'abc',
        branch: 'main',
      }),
      CONTEXT,
    )

    const { url, init, body } = sentRequest(fetchStub)
    expect(url).toBe(`${BASE}/periods/2026-2027.json`)
    expect(init?.method).toBe('PUT')
    expect(body).toEqual({
      message: 'data(2026-2027): 1 edit in settings',
      content: 'e30=',
      sha: 'abc',
      branch: 'develop',
    })
  })

  it('forwards a put without sha to create the file', async () => {
    const fetchStub = stubGithub(201, {})

    await handler(
      putEvent({
        path: 'periods/2027-2028.json',
        message: 'data(2027-2028): create period',
        content: 'e30=',
      }),
      CONTEXT,
    )

    expect(sentRequest(fetchStub).body).toEqual({
      message: 'data(2027-2028): create period',
      content: 'e30=',
      branch: 'develop',
    })
  })

  it('refuses a put outside the periods folder', async () => {
    const fetchStub = stubGithub()

    const response = expectResponse(
      await handler(putEvent({ path: 'README.md', message: 'x', content: 'e30=' }), CONTEXT),
    )

    expect(response.statusCode).toBe(403)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('refuses a put to the periods folder itself', async () => {
    const response = expectResponse(
      await handler(putEvent({ path: 'periods', message: 'x', content: 'e30=' }), CONTEXT),
    )

    expect(response.statusCode).toBe(403)
  })

  it('refuses a put for another repo', async () => {
    const fetchStub = stubGithub()

    const response = expectResponse(
      await handler(
        putEvent({
          owner: 'someone',
          repo: 'else',
          path: 'periods/a.json',
          message: 'x',
          content: 'e30=',
        }),
        CONTEXT,
      ),
    )

    expect(response.statusCode).toBe(403)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('answers 400 on a malformed body', async () => {
    const response = expectResponse(
      await handler(putEvent({ path: 'periods/a.json', content: 'e30=' }), CONTEXT),
    )

    expect(response.statusCode).toBe(400)
  })

  it('passes GitHub 409 through', async () => {
    stubGithub(409, { message: 'sha does not match' })

    const response = expectResponse(
      await handler(
        putEvent({ path: 'periods/a.json', message: 'x', content: 'e30=', sha: 'stale' }),
        CONTEXT,
      ),
    )

    expect(response.statusCode).toBe(409)
  })
})

describe('github-api-proxy, configuration', () => {
  const operations = {
    list: () => getEvent({ path: 'periods' }),
    get: () => getEvent({ path: 'periods/2026-2027.json' }),
    put: () => putEvent({ path: 'periods/2026-2027.json', message: 'x', content: 'e30=' }),
  }

  it.each([
    ['DATA_REPO', undefined],
    ['DATA_REPO', ''],
    ['DATA_REPO', ' '],
    ['DATA_REPO', 'not-owner-name'],
    ['DATA_REPO', 'owner/name/extra'],
    ['DATA_BRANCH', undefined],
    ['DATA_BRANCH', ''],
    ['DATA_BRANCH', ' '],
  ])('fails closed when %s is %j, on every operation', async (name, value) => {
    for (const [operation, buildOperationEvent] of Object.entries(operations)) {
      if (value === undefined) {
        vi.stubEnv(name, undefined)
      } else {
        vi.stubEnv(name, value)
      }
      vi.mocked(console.error).mockClear()
      const fetchStub = stubGithub()

      const response = expectResponse(await handler(buildOperationEvent(), CONTEXT))

      expect(response.statusCode, operation).toBe(500)
      expect(JSON.parse(response.body ?? ''), operation).toEqual({ error: 'misconfigured' })
      expect(response.body, operation).not.toContain(name)
      expect(JSON.stringify(vi.mocked(console.error).mock.calls), operation).toContain(name)
      expect(fetchStub, operation).not.toHaveBeenCalled()
    }
  })
})

describe('github-api-proxy, meter pictures', () => {
  const FILE = 'period-attachments/2026-2027/electricity.jpg'
  // FF D8 FF E0: a JPEG header
  const jpeg = (extra = 0) =>
    Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(extra)])
  const picturePut = (path: string, content: string) =>
    putEvent({ path, message: 'data(2026-2027): meter picture', content })

  it('lists one period folder and gets a picture as binary', async () => {
    const fetchStub = vi.fn(async () => new Response(jpeg(), { status: 200 }))
    vi.stubGlobal('fetch', fetchStub)

    const response = expectResponse(await handler(getEvent({ path: FILE }), CONTEXT))

    expect(sentRequest(fetchStub as never).url).toBe(`${BASE}/${FILE}?ref=develop`)
    expect(
      ((fetchStub.mock.calls[0] as unknown[])[1] as RequestInit).headers as Record<string, string>,
    ).toMatchObject({ Accept: 'application/vnd.github.raw+json' })
    expect(response.isBase64Encoded).toBe(true)
    expect(response.headers?.['Content-Type']).toBe('image/jpeg')
    expect(response.body).toBe(jpeg().toString('base64'))

    const list = stubGithub()
    await handler(getEvent({ path: 'period-attachments/2026-2027' }), CONTEXT)
    expect(sentRequest(list).url).toBe(`${BASE}/period-attachments/2026-2027?ref=develop`)
  })

  it('puts a JPEG with its sha', async () => {
    const fetchStub = stubGithub(200, {})

    await handler(
      putEvent({ path: FILE, message: 'm', content: jpeg().toString('base64'), sha: 'abc' }),
      CONTEXT,
    )

    expect(sentRequest(fetchStub).body).toEqual({
      message: 'm',
      content: jpeg().toString('base64'),
      sha: 'abc',
      branch: 'develop',
    })
  })

  it.each([
    'period-attachments',
    'period-attachments/2026',
    'period-attachments/abcd-efgh/electricity.jpg',
    'period-attachments/2026-2027/gas.jpg',
    'period-attachments/2026-2027/electricity.png',
    'period-attachments/2026-2027/electricity.jpg/x',
    'period-attachments/2026-2027/../electricity.jpg',
    'period-attachments//2026-2027/electricity.jpg',
  ])('refuses the path %j', async (path) => {
    const fetchStub = stubGithub()

    const read = expectResponse(await handler(getEvent({ path }), CONTEXT))
    const write = expectResponse(
      await handler(picturePut(path, jpeg().toString('base64')), CONTEXT),
    )

    expect([read.statusCode, write.statusCode]).toEqual([403, 403])
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('refuses a put to the picture folder of a period', async () => {
    const response = expectResponse(
      await handler(picturePut('period-attachments/2026-2027', jpeg().toString('base64')), CONTEXT),
    )

    expect(response.statusCode).toBe(403)
  })

  it('refuses content that is not a JPEG with 415', async () => {
    const fetchStub = stubGithub()
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64')

    for (const content of [png, 'not base64!', '']) {
      const response = expectResponse(await handler(picturePut(FILE, content), CONTEXT))
      expect(response.statusCode).toBe(415)
    }
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('refuses a picture over 2 MB with 413, and accepts one at the cap', async () => {
    const fetchStub = stubGithub()
    const cap = 2 * 1024 * 1024

    const tooBig = expectResponse(
      await handler(picturePut(FILE, jpeg(cap).toString('base64')), CONTEXT),
    )
    expect(tooBig.statusCode).toBe(413)
    expect(fetchStub).not.toHaveBeenCalled()

    await handler(picturePut(FILE, jpeg(cap - 4).toString('base64')), CONTEXT)
    expect(fetchStub).toHaveBeenCalledOnce()
  })
})

describe('github-api-proxy, period names', () => {
  const jpegContent = Buffer.from([0xff, 0xd8, 0xff, 0xe0]).toString('base64')

  it.each(['2026-09-01_2027-08-31', '2026-2027'])(
    'gets and puts the period file and the picture of %s',
    async (period) => {
      for (const path of [
        `periods/${period}.json`,
        `period-attachments/${period}/electricity.jpg`,
      ]) {
        const fetchStub = stubGithub(200, {})

        const read = expectResponse(await handler(getEvent({ path }), CONTEXT))
        const write = expectResponse(
          await handler(putEvent({ path, message: 'm', content: jpegContent }), CONTEXT),
        )

        expect([read.statusCode, write.statusCode], path).toEqual([200, 200])
        expect(fetchStub).toHaveBeenCalledTimes(2)
      }

      const list = stubGithub()
      await handler(getEvent({ path: `period-attachments/${period}` }), CONTEXT)
      expect(sentRequest(list).url).toBe(`${BASE}/period-attachments/${period}?ref=develop`)
    },
  )

  it.each([
    'period-attachments/2026-09-01',
    'period-attachments/2026-09-01-2027-08-31/electricity.jpg',
    'period-attachments/2026-9-1_2027-8-31/electricity.jpg',
    'period-attachments/2026-09-01_2027/electricity.jpg',
    'period-attachments/2026-09-01_2027-08-31/gas.jpg',
  ])('refuses the malformed name %j', async (path) => {
    const fetchStub = stubGithub()

    const response = expectResponse(await handler(getEvent({ path }), CONTEXT))

    expect(response.statusCode).toBe(403)
    expect(fetchStub).not.toHaveBeenCalled()
  })
})

describe('github-api-proxy, delete', () => {
  const removal = (path: string) => deleteEvent({ path, message: 'data: remove', sha: 'abc' })

  it.each(['periods/2026-2027.json', 'period-attachments/2026-2027/electricity.jpg'])(
    'forwards the delete of the old-form %j with its sha, on the configured branch',
    async (path) => {
      const fetchStub = stubGithub(200, {})

      const response = expectResponse(await handler(removal(path), CONTEXT))

      expect(response.statusCode).toBe(200)
      const { url, init, body } = sentRequest(fetchStub)
      expect(url).toBe(`${BASE}/${path}`)
      expect(init?.method).toBe('DELETE')
      expect(body).toEqual({ message: 'data: remove', sha: 'abc', branch: 'develop' })
    },
  )

  it.each([
    'periods/2026-09-01_2027-08-31.json',
    'period-attachments/2026-09-01_2027-08-31/electricity.jpg',
    'README.md',
    'other/2026-2027.json',
    'periods',
    'periods/a.json',
    'periods/2026-2027',
    'periods/2026-2027.json/x',
    'periods/sub/2026-2027.json',
    'periods/../periods/2026-2027.json',
    'period-attachments/2026-2027',
    'period-attachments/2026-2027/gas.jpg',
  ])('refuses the delete of %j', async (path) => {
    const fetchStub = stubGithub()

    const response = expectResponse(await handler(removal(path), CONTEXT))

    expect(response.statusCode).toBe(403)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('refuses a delete for another repo', async () => {
    const fetchStub = stubGithub()

    const response = expectResponse(
      await handler(
        deleteEvent({
          repo: 'else',
          path: 'periods/2026-2027.json',
          message: 'm',
          sha: 'abc',
        }),
        CONTEXT,
      ),
    )

    expect(response.statusCode).toBe(403)
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it.each([{ message: 'm' }, { message: 'm', sha: '' }, { sha: 'abc' }])(
    'answers 400 on a delete with only %j',
    async (fields) => {
      const fetchStub = stubGithub()

      const response = expectResponse(
        await handler(deleteEvent({ path: 'periods/2026-2027.json', ...fields }), CONTEXT),
      )

      expect(response.statusCode).toBe(400)
      expect(fetchStub).not.toHaveBeenCalled()
    },
  )
})
