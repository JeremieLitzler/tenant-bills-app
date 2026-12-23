// Client side of the GitHub data proxy (netlify/functions/github-api-proxy). Vue-free: it is
// reached only through the period state (src/composables/usePeriods.ts). The browser never sees
// the token and never names a repo, a branch or a folder other than `periods`.
import { isPeriodId } from '@/domain/periodId'

const PROXY_PATH = '/.netlify/functions/github-api-proxy'
const PERIODS_FOLDER = 'periods'
// The stem of a JSON file; `isPeriodId` then keeps the period files.
// The stem of a JSON file; `isPeriodId` then keeps the period files.
const PERIOD_FILE_PATTERN = /^(.+)\.json$/

// The proxy answered 401: no token cookie, or GitHub rejected it.
export class UnauthorizedError extends Error {
  constructor() {
    super('Not authenticated')
    this.name = 'UnauthorizedError'
  }
}

// The proxy answered 2xx but the body has the wrong shape. Not a TypeError: fetch throws that one
// on a network failure, and the two must stay distinguishable.
export class MalformedResponseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MalformedResponseError'
  }
}

// The proxy answered 404 for a period file: it does not exist in the data repo.
export class NotFoundError extends Error {
  constructor() {
    super('Not found')
    this.name = 'NotFoundError'
  }
}

// Which part of the data location github-data-check found wrong (#104, src/sync/dataLocationCheck.ts).
export type DataCause = 'repo' | 'branch'

// The proxy answered 500 `misconfigured`: DATA_REPO or DATA_BRANCH is missing or malformed. The
// variable is named in the function log only, so nothing here can say which one. When the data
// location is well-formed but wrong (found by the data location check after a 404), `dataCause` says which.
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

interface FolderEntry {
  name: string
  type: string
  sha?: unknown
}

async function readPeriodsFolder(): Promise<FolderEntry[] | undefined> {
  const response = await fetch(`${PROXY_PATH}?path=${PERIODS_FOLDER}`)
  if (response.status === 404) {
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
    throw new MalformedResponseError('Listing the periods returned something other than a list')
  }
  return entries as FolderEntry[]
}

// The identifiers of the period files in the data repo, e.g. ['2025-2026', '2026-2027'].
// A periods folder that does not exist yet (GitHub 404) is an empty list; the loaders tell that from a wrong
// repo or branch (src/sync/dataLocationCheck.ts).
export async function listPeriodIds(): Promise<string[]> {
  const entries = (await readPeriodsFolder()) ?? []
  return entries
    .filter((entry) => entry.type === 'file')
    .map((entry) => PERIOD_FILE_PATTERN.exec(entry.name)?.[1])
    .filter(isPeriodId)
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
    throw new MalformedResponseError(`Listing the periods returned no SHA for ${id}`)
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
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.codePointAt(0) ?? 0))
}

// One period file and its SHA. Throws NotFoundError when the file does not exist (GitHub 404).
export async function getPeriodFile(id: string): Promise<PeriodFileContent> {
  const response = await fetch(`${PROXY_PATH}?path=${PERIODS_FOLDER}/${id}.json`)
  if (response.status === 404) {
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
    throw new MalformedResponseError(
      `Loading the period ${id} returned something other than a file`,
    )
  }
  return { json: JSON.parse(decodeBase64Utf8(answer.content)), sha: answer.sha }
}

function encodeBase64Utf8(text: string): string {
  return btoa(String.fromCodePoint(...new TextEncoder().encode(text)))
}

// Deletes one period file as one commit; the proxy accepts old `YYYY-YYYY` names only. A file
// already gone counts as deleted.
export async function deletePeriodFile(id: string, sha: string, message: string): Promise<void> {
  await deleteFile(`${PERIODS_FOLDER}/${id}.json`, sha, message)
}

export async function deleteFile(path: string, sha: string, message: string): Promise<void> {
  const response = await fetch(PROXY_PATH, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, message, sha }),
  })
  if (response.status === 401) throw new UnauthorizedError()
  if (response.status === 409) throw new ConflictError()
  if (!response.ok && response.status !== 404) await throwHttpError(response, `Deleting ${path}`)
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
    throw new MalformedResponseError(`Saving the period ${id} returned no SHA`)
  }
  return answer.content.sha
}
