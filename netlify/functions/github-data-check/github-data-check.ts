// GET, no input: tells which part of the data location is wrong, after the proxy answered 404 (#104).
// Two status-only calls with the `gh_token` cookie token on the repo named by DATA_REPO, then on the
// branch named by DATA_BRANCH. Answers { cause: 'repo' | 'branch' | null }: `repo` when the repo is
// missing or not visible to the token (GitHub answers 404 either way), `branch` when only the branch
// is missing, null when both exist (the folder or file is what is missing). The client names nothing.
import type { Handler, HandlerEvent, HandlerResponse } from '@netlify/functions'

import { buildExpiredCookie, isHttpsRequest, parseCookies, TOKEN_COOKIE_NAME } from '../lib/cookies'
import { type DataTarget, readDataTarget } from '../lib/environment'
import { jsonResponse } from '../lib/http-responses'

// The constants, the headers and the 401 answer below mirror github-api-proxy on purpose: that function
// stays untouched (#104), so they are not shared yet. Change both together, or extract them into lib/.
const GITHUB_API_BASE = 'https://api.github.com'
const GITHUB_ACCEPT_HEADER = 'application/vnd.github+json'
const USER_AGENT = 'tenant-bills-app/1.0'

export const handler: Handler = async (event: HandlerEvent) => {
  if (event.httpMethod !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed' })
  }

  const accessToken = parseCookies(event.headers.cookie)[TOKEN_COOKIE_NAME]
  if (!accessToken) {
    return jsonResponse(401, { error: 'Not authenticated' })
  }

  const target = readDataTarget()
  if (!target) {
    return jsonResponse(500, { error: 'misconfigured' })
  }

  const repoUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(target.repo)}`
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: GITHUB_ACCEPT_HEADER,
    'User-Agent': USER_AGENT,
  }
  const isSecureRequest = isHttpsRequest(event)

  const repoStatus = await statusOf(repoUrl, headers)
  const repoFailure = failureResponse(repoStatus, isSecureRequest)
  if (repoFailure) return repoFailure
  if (repoStatus === 404) return jsonResponse(200, { cause: 'repo' })

  const branchStatus = await statusOf(branchUrl(repoUrl, target), headers)
  const branchFailure = failureResponse(branchStatus, isSecureRequest)
  if (branchFailure) return branchFailure
  return jsonResponse(200, { cause: branchStatus === 404 ? 'branch' : null })
}

function branchUrl(repoUrl: string, target: DataTarget): string {
  return `${repoUrl}/branches/${encodeURIComponent(target.branch)}`
}

// The HTTP status, or undefined when GitHub cannot be reached.
async function statusOf(url: string, headers: Record<string, string>): Promise<number | undefined> {
  try {
    return (await fetch(url, { headers })).status
  } catch {
    return undefined
  }
}

// 200 and 404 are answers; a 401 is the dead token; anything else is GitHub failing.
function failureResponse(
  status: number | undefined,
  isSecureRequest: boolean,
): HandlerResponse | null {
  if (status === 200 || status === 404) return null
  if (status === 401) {
    return jsonResponse(401, { error: 'GitHub access token is invalid or expired' }, [
      buildExpiredCookie(TOKEN_COOKIE_NAME, isSecureRequest),
    ])
  }
  return jsonResponse(502, { error: 'Unable to check the data repo' })
}
