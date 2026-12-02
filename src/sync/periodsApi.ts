// Client side of the GitHub data proxy (netlify/functions/github-api-proxy). Vue-free: it is
// reached only through the period state (src/composables/usePeriods.ts). The browser never sees
// the token and never names a repo, a branch or a folder other than `periods`.
const PROXY_PATH = '/.netlify/functions/github-api-proxy'
const CHECK_PATH = '/.netlify/functions/github-data-check'
const PERIODS_FOLDER = 'periods'
const PERIOD_FILE_PATTERN = /^(\d{4}-\d{4})\.json$/

// The proxy answered 401: no token cookie, or GitHub rejected it.
export class UnauthorizedError extends Error {
  constructor() {
    super('Not authenticated')
    this.name = 'UnauthorizedError'
  }
}

// The proxy answered 404 for a period file: it does not exist in the data repo.
export class NotFoundError extends Error {
  constructor() {
    super('Not found')
    this.name = 'NotFoundError'
  }
}

// Which part of the data location github-data-check found wrong (#104).
export type DataCause = 'repo' | 'branch'

// The proxy answered 500 `misconfigured`: DATA_REPO or DATA_BRANCH is missing or malformed. The
// variable is named in the function log only, so nothing here can say which one. When the data
// location is well-formed but wrong (a 404 of a read, then github-data-check), `dataCause` says which.
export class MisconfiguredError extends Error {
  readonly dataCause: DataCause | undefined

  constructor(dataCause?: DataCause) {
    super('The data proxy is misconfigured')
    this.name = 'MisconfiguredError'
    this.dataCause = dataCause
  }
}

// A creation PUT (no SHA) answered 422: the period file already exists, and was left unchanged.
export class PeriodExistsError extends Error {
  constructor() {
    super('The period already exists')
    this.name = 'PeriodExistsError'
  }
}

// A PUT answered 409: the file changed since the SHA that was sent.
export class ConflictError extends Error {
  constructor() {
    super('The period changed meanwhile')
    this.name = 'ConflictError'
  }
}

async function throwHttpError(response: Response, action: string): Promise<never> {
  if (response.status === 500) {
    const answer: unknown = await response.json().catch(() => undefined)
    if ((answer as { error?: unknown } | undefined)?.error === 'misconfigured') {
      throw new MisconfiguredError()
    }
  }
  throw new Error(`${action} failed (${response.status})`)
}

// After a 404 of a read: GitHub answers it for a missing repo or branch as for a missing folder or
// file. github-data-check tells which; a wrong repo or branch throws MisconfiguredError, and
// anything else (nothing wrong, or the check failing) returns so the caller keeps its reading of the
// 404. A 401 ends the session as on every call.
async function throwWhenDataLocationIsWrong(): Promise<void> {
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

interface FolderEntry {
  name: string
  type: string
  sha?: unknown
}

async function readPeriodsFolder(): Promise<FolderEntry[] | undefined> {
  const response = await fetch(`${PROXY_PATH}?path=${PERIODS_FOLDER}`)
  if (response.status === 404) {
    await throwWhenDataLocationIsWrong()
    return undefined
  }
  if (response.status === 401) {
    throw new UnauthorizedError()
  }
  if (!response.ok) {
    return throwHttpError(response, 'Listing the periods')
  }
  const entries: unknown = await response.json()
  if (!Array.isArray(entries)) {
    throw new Error('Listing the periods returned something other than a list')
  }
  return entries as FolderEntry[]
}

// The identifiers of the period files in the data repo, e.g. ['2025-2026', '2026-2027'].
// A periods folder that does not exist yet (GitHub 404, on a repo and branch that exist) is an empty list.
export async function listPeriodIds(): Promise<string[]> {
  const entries = (await readPeriodsFolder()) ?? []
  return entries
    .filter((entry) => entry.type === 'file')
    .map((entry) => PERIOD_FILE_PATTERN.exec(entry.name)?.[1])
    .filter((id): id is string => id !== undefined)
    .sort()
}

// The SHA of one period file in the data repo, read from the folder listing so the file itself is
// not downloaded. Throws NotFoundError when the file is not listed.
export async function getPeriodSha(id: string): Promise<string> {
  const entries = (await readPeriodsFolder()) ?? []
  const entry = entries.find((candidate) => candidate.name === `${id}.json`)
  if (!entry) {
    throw new NotFoundError()
  }
  if (typeof entry.sha !== 'string') {
    throw new Error(`Listing the periods returned no SHA for ${id}`)
  }
  return entry.sha
}

export interface PeriodFileContent {
  // The parsed JSON, not yet validated (src/domain/validatePeriodFile.ts).
  json: unknown
  // Kept for later writes: a PUT without it would overwrite a newer version.
  sha: string
}

interface ContentsFile {
  sha?: unknown
  content?: unknown
}

function decodeBase64Utf8(base64: string): string {
  const binary = atob(base64.replace(/\s/g, ''))
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
}

// One period file and its SHA. Throws NotFoundError when the file does not exist (GitHub 404).
export async function getPeriodFile(id: string): Promise<PeriodFileContent> {
  const response = await fetch(`${PROXY_PATH}?path=${PERIODS_FOLDER}/${id}.json`)
  if (response.status === 404) {
    await throwWhenDataLocationIsWrong()
    throw new NotFoundError()
  }
  if (response.status === 401) {
    throw new UnauthorizedError()
  }
  if (!response.ok) {
    return throwHttpError(response, `Loading the period ${id}`)
  }
  const answer = (await response.json()) as ContentsFile
  if (typeof answer?.content !== 'string' || typeof answer.sha !== 'string') {
    throw new Error(`Loading the period ${id} returned something other than a file`)
  }
  return { json: JSON.parse(decodeBase64Utf8(answer.content)), sha: answer.sha }
}

function encodeBase64Utf8(text: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)))
}

// Writes one period file as one commit and returns the new SHA. `sha` is the SHA being replaced;
// a 409 (ConflictError) means the file changed meanwhile (the drain rebases, ADR 0004). Without `sha` the file is
// created, and GitHub's 422 for a file already there becomes a PeriodExistsError.
export async function putPeriodFile(
  id: string,
  text: string,
  sha: string | undefined,
  message: string,
): Promise<string> {
  const response = await fetch(PROXY_PATH, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      path: `${PERIODS_FOLDER}/${id}.json`,
      message,
      content: encodeBase64Utf8(text),
      sha,
    }),
  })
  if (response.status === 401) {
    throw new UnauthorizedError()
  }
  if (response.status === 409) {
    throw new ConflictError()
  }
  if (response.status === 422 && sha === undefined) {
    throw new PeriodExistsError()
  }
  if (!response.ok) {
    return throwHttpError(response, `Saving the period ${id}`)
  }
  const answer = (await response.json()) as { content?: { sha?: unknown } }
  if (typeof answer?.content?.sha !== 'string') {
    throw new Error(`Saving the period ${id} returned no SHA`)
  }
  return answer.content.sha
}
