// After the proxy answered 404, or listed nothing: GitHub answers 404 for a missing repo or branch as
// for a missing folder or file (#104). github-data-check tells which; a wrong repo or branch throws
// MisconfiguredError, and anything else (nothing wrong, or the check failing) returns so the caller keeps
// its reading of the 404. A 401 ends the session as on every call. Vue-free; called by the loaders only.
import { MisconfiguredError, UnauthorizedError } from '@/sync/periodsApi'

const CHECK_PATH = '/.netlify/functions/github-data-check'

export async function throwWhenDataLocationIsWrong(): Promise<void> {
  let response: Response
  try {
    response = await fetch(CHECK_PATH)
  } catch (error) {
    console.error('Checking the data repo failed', error)
    return
  }
  if (response.status === 401) {
    throw new UnauthorizedError()
  }
  if (!response.ok) {
    console.error(`Checking the data repo failed (${response.status})`)
    return
  }
  const answer = (await response.json().catch(() => undefined)) as { cause?: unknown } | undefined
  if (answer?.cause === 'repo' || answer?.cause === 'branch') {
    throw new MisconfiguredError(answer.cause)
  }
}
