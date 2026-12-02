// Calls the real GitHub API, to prove what GitHub answers for a missing repo and a missing branch (#104).
// Skipped unless GH_TEST_TOKEN holds a token that can see JeremieLitzler/tenant-bills-data (the CI has none):
//   GH_TEST_TOKEN=$(gh auth token) pnpm exec vitest run netlify/functions/github-data-check/github-data-check.real
import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildEvent, CONTEXT, expectResponse } from '../../../tests/helpers/netlify-event'
import { handler } from './github-data-check'

const token = process.env.GH_TEST_TOKEN

async function causeFor(repository: string, branch: string) {
  vi.stubEnv('DATA_REPO', repository)
  vi.stubEnv('DATA_BRANCH', branch)
  const response = expectResponse(
    await handler(
      buildEvent({ httpMethod: 'GET', headers: { cookie: `gh_token=${token}` } }),
      CONTEXT,
    ),
  )
  return { status: response.statusCode, body: JSON.parse(response.body ?? '') }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe.skipIf(!token)('github-data-check, against GitHub', () => {
  it('finds the repo cause when the repo does not exist', async () => {
    expect(await causeFor('JeremieLitzler/tenant-bills-data-not-exist', 'doesnt-exist')).toEqual({
      status: 200,
      body: { cause: 'repo' },
    })
  })

  it('finds the branch cause when only the branch does not exist', async () => {
    expect(await causeFor('JeremieLitzler/tenant-bills-data', 'doesnt-exist')).toEqual({
      status: 200,
      body: { cause: 'branch' },
    })
  })

  // The control: it proves the token works, so the two answers above are not a 404 in disguise.
  it('finds no cause when the repo and the branch exist', async () => {
    expect(await causeFor('JeremieLitzler/tenant-bills-data', 'develop')).toEqual({
      status: 200,
      body: { cause: null },
    })
  })
})
