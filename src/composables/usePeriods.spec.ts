import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { effectScope, type MaybeRefOrGetter, ref } from 'vue'

import { completeMonth, validPeriodJson } from '@tests/helpers/periodFile'

const listPeriodIds = vi.fn<() => Promise<string[]>>()
const getPeriodSha = vi.fn<(id: string) => Promise<string>>()
const pendingCountFor = vi.fn<(id: string) => number>(() => 0)
const putPeriodFile = vi.fn<(...args: unknown[]) => Promise<string>>()
const getPeriodFile = vi.fn<(id: string) => Promise<{ json: unknown; sha: string }>>()

class UnauthorizedError extends Error {}
class NotFoundError extends Error {}
class MisconfiguredError extends Error {
  constructor(readonly dataCause?: 'repo' | 'branch') {
    super()
  }
}
class PeriodExistsError extends Error {}

vi.mock('@/sync/periodsApi', () => ({
  listPeriodIds,
  getPeriodFile,
  getPeriodSha,
  putPeriodFile,
  PeriodExistsError,
  UnauthorizedError,
  NotFoundError,
  MisconfiguredError,
}))

vi.mock('@/composables/pendingPatches', () => ({ pendingCountFor, pendingCount: { value: 0 } }))

const enqueue = vi.fn<(patch: unknown) => Promise<void>>()
const drain = vi.fn<() => Promise<Map<string, string>>>()
vi.mock('@/composables/useSaveQueue', () => ({
  useSaveQueue: () => ({ enqueue, drain, syncState: { value: 'idle' } }),
}))

const listPatches = vi.fn<() => Promise<unknown[]>>()
vi.mock('@/sync/patchQueue', () => ({ listPatches }))

const readPeriodCopy = vi.fn<(id: string) => Promise<unknown>>()
const savePeriodCopy = vi.fn<(copy: unknown) => Promise<void>>()
vi.mock('@/sync/periodCopies', () => ({ readPeriodCopy, savePeriodCopy }))

const saveEstimate = vi.fn<(...args: unknown[]) => Promise<void>>()
vi.mock('@/sync/estimateCopies', () => ({
  saveEstimate,
  readEstimate: async () => undefined,
  removeEstimate: async () => {},
}))

async function loadPeriods(signedInAs = 'JeremieLitzler') {
  vi.resetModules()
  document.cookie = `gh_login=${signedInAs}; Path=/`
  const { usePeriod, usePeriods } = await import('./usePeriods')
  const { useSession } = await import('./useSession')
  return { periods: usePeriods(), session: useSession(), usePeriod }
}

beforeEach(() => {
  listPeriodIds.mockReset()
  indexedDB = new IDBFactory() // the cached period list must not leak between tests
  getPeriodFile.mockReset()
  getPeriodSha.mockReset()
  pendingCountFor.mockReset()
  pendingCountFor.mockReturnValue(0)
  enqueue.mockReset()
  enqueue.mockResolvedValue()
  drain.mockReset()
  drain.mockResolvedValue(new Map())
  listPatches.mockReset()
  listPatches.mockResolvedValue([])
  readPeriodCopy.mockReset()
  readPeriodCopy.mockResolvedValue(undefined)
  savePeriodCopy.mockReset()
  savePeriodCopy.mockResolvedValue()
  document.cookie = 'gh_login=; Path=/; Max-Age=0'
})

describe('usePeriods, period list', () => {
  it('starts idle with no period', async () => {
    const { periods } = await loadPeriods()

    expect(periods.periodIds.value).toEqual([])
    expect(periods.listStatus.value).toBe('idle')
  })

  it('exposes the periods found in the data repo', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026', '2026-2027'])
    const { periods } = await loadPeriods()

    await periods.loadPeriodIds()

    expect(periods.periodIds.value).toEqual(['2025-2026', '2026-2027'])
    expect(periods.listStatus.value).toBe('ready')
  })

  it('is loading while the request is pending', async () => {
    let finish: (ids: string[]) => void = () => {}
    listPeriodIds.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { periods } = await loadPeriods()

    const loading = periods.loadPeriodIds()
    expect(periods.listStatus.value).toBe('loading')
    finish([])
    await loading

    expect(periods.listStatus.value).toBe('ready')
  })

  it('shows an empty list, not an error, when there is no period', async () => {
    listPeriodIds.mockResolvedValue([])
    const { periods } = await loadPeriods()

    await periods.loadPeriodIds()

    expect(periods.periodIds.value).toEqual([])
    expect(periods.listStatus.value).toBe('ready')
  })

  it('shows the cached list with an info toast when the list cannot be read', async () => {
    listPeriodIds.mockResolvedValueOnce(['2025-2026']).mockRejectedValueOnce(new Error('offline'))
    const { periods } = await loadPeriods()
    await periods.loadPeriodIds()

    await periods.loadPeriodIds()

    expect(periods.periodIds.value).toEqual(['2025-2026'])
    expect(periods.listStatus.value).toBe('ready')
    const { useToasts } = await import('./useToasts')
    expect(useToasts().toasts.value.map((t) => t.message)).toContain(
      "L'application présente les données sauvegardées sur votre appareil.",
    )
  })

  it('reports an error on a failure, and keeps the session', async () => {
    listPeriodIds.mockRejectedValue(new Error('500'))
    const { periods, session } = await loadPeriods()

    await periods.loadPeriodIds()

    expect(periods.listStatus.value).toBe('error')
    expect(session.isSignedIn.value).toBe(true)
  })
})

describe('usePeriods, misconfigured proxy', () => {
  it('reports misconfigured on the list, and keeps the session', async () => {
    listPeriodIds.mockRejectedValue(new MisconfiguredError())
    const { periods, session } = await loadPeriods()

    await periods.loadPeriodIds()

    expect(periods.listStatus.value).toBe('misconfigured')
    expect(session.isSignedIn.value).toBe(true)
  })

  it('reports misconfigured on a period, and keeps the session', async () => {
    getPeriodFile.mockRejectedValue(new MisconfiguredError())
    const { usePeriod, session } = await loadPeriods()

    const period = await openPeriod(usePeriod)

    expect(period.status.value).toBe('misconfigured')
    expect(session.isSignedIn.value).toBe(true)
  })
})

describe('usePeriods, a wrong data repo or branch (#104)', () => {
  const GENERAL =
    "L'application n'est pas configurée correctement. Consultez les journaux des fonctions Netlify."
  const REPO_LINE =
    "Le dépôt de données est introuvable, ou votre compte GitHub n'y a pas accès. Vérifiez la variable DATA_REPO dans Netlify."
  const BRANCH_LINE =
    'La branche de données est introuvable. Vérifiez la variable DATA_BRANCH dans Netlify.'

  async function toastMessages() {
    const { useToasts } = await import('./useToasts')
    return useToasts().toasts.value.map((t) => t.message)
  }

  it.each([
    ['repo', REPO_LINE],
    ['branch', BRANCH_LINE],
  ] as const)('the list names the %s in the toast', async (cause, line) => {
    listPeriodIds.mockRejectedValue(new MisconfiguredError(cause))
    const { periods } = await loadPeriods()

    await periods.loadPeriodIds()

    expect(periods.listStatus.value).toBe('misconfigured')
    expect(await toastMessages()).toEqual([`${GENERAL} ${line}`])
  })

  it.each([
    ['repo', REPO_LINE],
    ['branch', BRANCH_LINE],
  ] as const)('a period names the %s in the toast', async (cause, line) => {
    getPeriodFile.mockRejectedValue(new MisconfiguredError(cause))
    const { usePeriod } = await loadPeriods()

    const period = await openPeriod(usePeriod)

    expect(period.status.value).toBe('misconfigured')
    expect(await toastMessages()).toEqual([`${GENERAL} ${line}`])
  })

  it('keeps the general sentence alone when no cause is known', async () => {
    listPeriodIds.mockRejectedValue(new MisconfiguredError())
    const { periods } = await loadPeriods()

    await periods.loadPeriodIds()

    expect(await toastMessages()).toEqual([GENERAL])
  })
})

describe('usePeriods, 401', () => {
  it('expires the session and does not redirect', async () => {
    const { UnauthorizedError: SyncUnauthorized } = await import('@/sync/periodsApi')
    listPeriodIds.mockRejectedValue(new SyncUnauthorized())
    const { periods, session } = await loadPeriods()
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })

    await periods.loadPeriodIds()

    expect(session.isSignedIn.value).toBe(false)
    expect(assign).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})

// Runs `usePeriod` the way a page does, on setup, then waits for the request.
async function openPeriod(
  usePeriod: (id: MaybeRefOrGetter<string>) => ReturnType<typeof import('./usePeriods').usePeriod>,
  id: MaybeRefOrGetter<string> = '2026-2027',
) {
  const period = effectScope().run(() => usePeriod(id))!
  await vi.waitFor(() => expect(period.status.value).not.toBe('loading'))
  return period
}

describe('usePeriod', () => {
  it('is loading until the file arrives, then ready with the file and its SHA', async () => {
    let finish: (value: { json: unknown; sha: string }) => void = () => {}
    getPeriodFile.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { usePeriod } = await loadPeriods()

    const period = effectScope().run(() => usePeriod('2026-2027'))!
    expect(period.status.value).toBe('loading')
    expect(period.file.value).toBeUndefined()
    finish({ json: validPeriodJson(), sha: 'sha-1' })
    await vi.waitFor(() => expect(period.status.value).toBe('ready'))

    expect(period.file.value?.periodName).toBe('2026-2027')
    expect(period.file.value?.months).toHaveLength(12)
    expect(period.sha.value).toBe('sha-1')
    expect(period.isReadOnly.value).toBe(false)
    expect(period.problems.value).toEqual([])
  })

  it('opens a file breaking a validation rule read-only, with the problems', async () => {
    getPeriodFile.mockResolvedValue({ json: { ...validPeriodJson(), schemaVersion: 1 }, sha: 's' })
    const { usePeriod } = await loadPeriods()

    const period = await openPeriod(usePeriod)

    expect(period.status.value).toBe('ready')
    expect(period.isReadOnly.value).toBe(true)
    expect(period.problems.value).toEqual([{ code: 'schema-version' }])
    expect(period.file.value).toBeDefined()
  })

  it('shows the last local copy with the queued edits and says so when the remote is unreachable', async () => {
    getPeriodFile.mockRejectedValue(new TypeError('Failed to fetch'))
    readPeriodCopy.mockResolvedValue({ id: '2026-2027', json: validPeriodJson(), sha: 'copy-sha' })
    listPatches.mockResolvedValue([
      { period: '2026-2027', month: '2026-09', field: 'internet.billedAmount', value: 42 },
    ])
    const { usePeriod } = await loadPeriods()
    const { useToasts } = await import('./useToasts')

    const period = await openPeriod(usePeriod)

    expect(period.status.value).toBe('ready')
    expect(period.sha.value).toBe('copy-sha')
    expect(period.file.value?.months[0].internet.billedAmount).toBe(42)
    expect(useToasts().toasts.value).toMatchObject([
      {
        level: 'info',
        message: "L'application présente les données sauvegardées sur votre appareil.",
      },
    ])
  })

  it('does not fetch a loaded period again when the page is opened again', async () => {
    getPeriodFile.mockResolvedValue({ json: validPeriodJson(), sha: 's' })
    const { usePeriod } = await loadPeriods()
    await openPeriod(usePeriod)

    const again = effectScope().run(() => usePeriod('2026-2027'))!

    expect(again.status.value).toBe('ready')
    expect(again.file.value?.periodName).toBe('2026-2027')
    expect(getPeriodFile).toHaveBeenCalledTimes(1)
  })

  it('pulls the remote file silently when a page opens a held period whose SHA changed', async () => {
    getPeriodFile.mockResolvedValue({ json: validPeriodJson(), sha: 's' })
    const { usePeriod } = await loadPeriods()
    await openPeriod(usePeriod)
    getPeriodSha.mockResolvedValue('s2')
    getPeriodFile.mockResolvedValue({ json: { ...validPeriodJson(), note: 'other' }, sha: 's2' })

    const again = effectScope().run(() => usePeriod('2026-2027', { checkRemote: true }))!

    await vi.waitFor(() => expect(again.sha.value).toBe('s2'))
    expect(again.file.value).toMatchObject({ note: 'other' })
  })

  it('skips that check while edits are queued, and stays silent when it fails', async () => {
    getPeriodFile.mockResolvedValue({ json: validPeriodJson(), sha: 's' })
    const { usePeriod } = await loadPeriods()
    await openPeriod(usePeriod)
    pendingCountFor.mockReturnValue(1)
    effectScope().run(() => usePeriod('2026-2027', { checkRemote: true }))
    await Promise.resolve()
    expect(getPeriodSha).not.toHaveBeenCalled()

    pendingCountFor.mockReturnValue(0)
    getPeriodSha.mockRejectedValue(new Error('offline'))
    effectScope().run(() => usePeriod('2026-2027', { checkRemote: true }))
    await vi.waitFor(() => expect(getPeriodSha).toHaveBeenCalledTimes(1))
    const { useToasts } = await import('./useToasts')
    expect(useToasts().toasts.value).toEqual([])
  })

  it('does not fetch twice when two pages ask while the first request is pending', async () => {
    getPeriodFile.mockResolvedValue({ json: validPeriodJson(), sha: 's' })
    const { usePeriod } = await loadPeriods()

    effectScope().run(() => usePeriod('2026-2027'))
    const second = await openPeriod(usePeriod)

    expect(second.status.value).toBe('ready')
    expect(getPeriodFile).toHaveBeenCalledTimes(1)
  })

  it('keeps each period apart and loads the new one when the identifier changes', async () => {
    getPeriodFile.mockImplementation(async (id) => ({ json: validPeriodJson(id), sha: id }))
    const { usePeriod } = await loadPeriods()
    const id = ref('2026-2027')
    const period = await openPeriod(usePeriod, id)

    id.value = '2025-2026'
    await vi.waitFor(() => expect(period.file.value?.periodName).toBe('2025-2026'))
    id.value = '2026-2027'

    await vi.waitFor(() => expect(period.file.value?.periodName).toBe('2026-2027'))
    expect(getPeriodFile).toHaveBeenCalledTimes(2)
  })

  it('is not found when the file does not exist', async () => {
    const { NotFoundError: SyncNotFound } = await import('@/sync/periodsApi')
    getPeriodFile.mockRejectedValue(new SyncNotFound())
    const { usePeriod, session } = await loadPeriods()

    const period = await openPeriod(usePeriod, '2031-2032')

    expect(period.status.value).toBe('not-found')
    expect(period.file.value).toBeUndefined()
    expect(session.isSignedIn.value).toBe(true)
  })

  it('is an error on a network or proxy failure, and asks again the next time', async () => {
    getPeriodFile.mockRejectedValueOnce(new Error('502'))
    getPeriodFile.mockResolvedValue({ json: validPeriodJson(), sha: 's' })
    const { usePeriod, session } = await loadPeriods()

    const failed = await openPeriod(usePeriod)
    expect(failed.status.value).toBe('error')
    expect(session.isSignedIn.value).toBe(true)
    const retried = await openPeriod(usePeriod)

    expect(retried.status.value).toBe('ready')
    expect(getPeriodFile).toHaveBeenCalledTimes(2)
  })

  it('is an error when the file is not shaped like a period file (unreadable)', async () => {
    getPeriodFile.mockResolvedValue({ json: ['nope'], sha: 's' })
    const { usePeriod } = await loadPeriods()

    const period = await openPeriod(usePeriod)

    expect(period.status.value).toBe('error')
    expect(period.file.value).toBeUndefined()
  })

  it('expires the session on a 401', async () => {
    const { UnauthorizedError: SyncUnauthorized } = await import('@/sync/periodsApi')
    getPeriodFile.mockRejectedValue(new SyncUnauthorized())
    const { usePeriod, session } = await loadPeriods()

    const period = await openPeriod(usePeriod)

    expect(period.status.value).toBe('error')
    expect(session.isSignedIn.value).toBe(false)
  })
})

describe('usePeriod, refresh', () => {
  async function openReady() {
    getPeriodFile.mockResolvedValue({ json: validPeriodJson(), sha: 'sha-1' })
    const { usePeriod, session } = await loadPeriods()
    return { period: await openPeriod(usePeriod), session }
  }

  it('reports up to date and downloads nothing when the SHA is unchanged', async () => {
    const { period } = await openReady()
    getPeriodSha.mockResolvedValue('sha-1')

    await period.refresh()

    expect(period.refreshStatus.value).toBe('up-to-date')
    expect(getPeriodFile).toHaveBeenCalledTimes(1)
    expect(period.sha.value).toBe('sha-1')
  })

  it('replaces the copy when the remote SHA differs', async () => {
    const { period } = await openReady()
    getPeriodSha.mockResolvedValue('sha-2')
    getPeriodFile.mockResolvedValue({
      json: { ...validPeriodJson(), note: 'changed' },
      sha: 'sha-2',
    })

    await period.refresh()

    expect(period.refreshStatus.value).toBe('updated')
    expect(period.sha.value).toBe('sha-2')
    expect(getPeriodFile).toHaveBeenCalledTimes(2)
    expect(period.file.value).toMatchObject({ note: 'changed' })
  })

  it('re-validates the new copy', async () => {
    const { period } = await openReady()
    getPeriodSha.mockResolvedValue('sha-2')
    getPeriodFile.mockResolvedValue({
      json: { ...validPeriodJson(), schemaVersion: 1 },
      sha: 'sha-2',
    })

    await period.refresh()

    expect(period.isReadOnly.value).toBe(true)
  })

  it('does nothing while edits are pending on the period', async () => {
    const { period } = await openReady()
    pendingCountFor.mockImplementation((id) => (id === '2026-2027' ? 2 : 0))

    expect(period.canRefresh.value).toBe(false)
    await period.refresh()

    expect(getPeriodSha).not.toHaveBeenCalled()
    expect(period.refreshStatus.value).toBe('idle')
  })

  it('is available once the period is ready and no edit is pending', async () => {
    const { period } = await openReady()

    expect(period.canRefresh.value).toBe(true)
  })

  it('keeps the loaded copy and reports a failure', async () => {
    const { period, session } = await openReady()
    getPeriodSha.mockRejectedValue(new Error('502'))

    await period.refresh()

    expect(period.refreshStatus.value).toBe('failed')
    expect(period.file.value?.periodName).toBe('2026-2027')
    expect(period.sha.value).toBe('sha-1')
    expect(session.isSignedIn.value).toBe(true)
  })

  it('keeps the loaded copy when the new file is not shaped like a period file', async () => {
    const { period } = await openReady()
    getPeriodSha.mockResolvedValue('sha-2')
    getPeriodFile.mockResolvedValue({ json: 'nonsense', sha: 'sha-2' })

    await period.refresh()

    expect(period.refreshStatus.value).toBe('failed')
    expect(period.sha.value).toBe('sha-1')
  })

  it('expires the session on a 401', async () => {
    const { period, session } = await openReady()
    getPeriodSha.mockRejectedValue(new UnauthorizedError())

    await period.refresh()

    expect(session.isSignedIn.value).toBe(false)
  })
})

describe('usePeriod, setCell', () => {
  async function openWritable(json: unknown = validPeriodJson()) {
    getPeriodFile.mockResolvedValue({ json, sha: 'sha-1' })
    const { usePeriod } = await loadPeriods()
    return openPeriod(usePeriod)
  }

  it('queues the patch, updates the loaded copy at once and takes the new SHA', async () => {
    const period = await openWritable()
    drain.mockResolvedValue(new Map([['2026-2027', 'sha-2']]))

    await period.setCell('2026-09', 'internet.billedAmount', 21)

    expect(enqueue).toHaveBeenCalledWith({
      period: '2026-2027',
      month: '2026-09',
      field: 'internet.billedAmount',
      value: 21,
    })
    expect(period.file.value?.months[0].internet).toEqual({ billedAmount: 21 })
    expect(period.sha.value).toBe('sha-2')
  })

  it('shows the merged file the drain wrote, with the other device edits', async () => {
    const period = await openWritable()
    const merged = validPeriodJson()
    merged.months[0].electricity = { mainBase: 1 }
    readPeriodCopy.mockResolvedValue({ id: '2026-2027', json: merged, sha: 'sha-2' })
    drain.mockResolvedValue(new Map([['2026-2027', 'sha-2']]))

    await period.setCell('2026-09', 'internet.billedAmount', 21)

    expect(period.file.value?.months[0].electricity).toEqual({ mainBase: 1 })
  })

  it('takes a top-level value with a null month', async () => {
    const period = await openWritable()

    await period.setCell(null, 'closedOn', '2027-10-11')

    expect(period.file.value?.closedOn).toBe('2027-10-11')
  })

  it('throws, and queues nothing, when the file is read-only', async () => {
    const period = await openWritable({ ...validPeriodJson(), schemaVersion: 1 })

    await expect(period.setCell('2026-09', 'internet.billedAmount', 21)).rejects.toThrow()

    expect(enqueue).not.toHaveBeenCalled()
  })

  it('throws, and queues nothing, when the period is closed', async () => {
    const period = await openWritable({ ...validPeriodJson(), closedOn: '2027-10-11' })

    await expect(period.setCell('2026-09', 'internet.billedAmount', 21)).rejects.toThrow()

    expect(enqueue).not.toHaveBeenCalled()
  })
})

describe("usePeriod, the first month's start date", () => {
  it('refuses to edit it, and queues nothing', async () => {
    getPeriodFile.mockResolvedValue({ json: validPeriodJson(), sha: 's' })
    const { usePeriod } = await loadPeriods()
    const period = await openPeriod(usePeriod)

    await expect(period.setCell('2026-09', 'common.startDate', '2026-09-20')).rejects.toThrow(
      'locked',
    )
    expect(enqueue).not.toHaveBeenCalled()
  })
})

describe('usePeriods, createPeriod', () => {
  const values = {
    tenantName: 'Jane Smith',
    landlordName: 'John',
    monthlyTenantBillAdvance: 70,
    heatPumpInvoiceEstimate: 154,
    startDate: '2027-09-12',
  }

  const NEW = '2027-09-12_2028-09-10'

  it('omits previousPeriodId for the first period', async () => {
    putPeriodFile.mockReset()
    putPeriodFile.mockResolvedValue('sha')
    listPeriodIds.mockResolvedValue([])
    const { periods } = await loadPeriods()
    await periods.loadPeriodIds()

    await periods.createPeriod(NEW, values)

    expect(JSON.parse(putPeriodFile.mock.calls[0][1] as string)).not.toHaveProperty(
      'previousPeriodId',
    )
  })

  it('creates the file without SHA, with the creation message, and lists the period', async () => {
    putPeriodFile.mockReset()
    putPeriodFile.mockResolvedValue('sha')
    listPeriodIds.mockResolvedValue(['2026-2027'])
    const { periods } = await loadPeriods()
    await periods.loadPeriodIds()

    await periods.createPeriod(NEW, values)

    const [id, text, sha, message] = putPeriodFile.mock.calls[0]
    expect([id, sha, message]).toEqual([NEW, undefined, `data(${NEW}): create period`])
    expect(JSON.parse(text as string)).toMatchObject({
      schemaVersion: 4,
      periodName: NEW,
      previousPeriodId: '2026-2027',
      months: [{ month: '2027-09', heatPumpMaintenance: { billedAmount: 12.83 } }],
    })
    expect(periods.periodIds.value).toEqual(['2026-2027', NEW])
  })

  it('refuses an existing period and leaves the list unchanged', async () => {
    putPeriodFile.mockReset()
    putPeriodFile.mockRejectedValue(new PeriodExistsError())
    listPeriodIds.mockResolvedValue(['2026-2027'])
    const { periods } = await loadPeriods()
    await periods.loadPeriodIds()

    await expect(periods.createPeriod('2026-2027', values)).rejects.toBeInstanceOf(
      PeriodExistsError,
    )
    expect(periods.periodIds.value).toEqual(['2026-2027'])
  })
})

describe('usePeriods, newPeriodRefusal', () => {
  const OLDER = '2025-09-14_2026-09-12'
  const LAST = '2026-09-14_2027-09-12'
  const NEW = '2027-09-12_2028-09-10'

  const period = (id: string, { schemaVersion = 4, months = 12 } = {}) => {
    const json = validPeriodJson(id)
    const entries = json.months.slice(0, months).map((m) => completeMonth(m.month))
    if (entries[11]) entries[11].common.endDate = '2027-09-12'
    return { ...json, schemaVersion, months: entries }
  }

  async function refusal(files: Record<string, unknown>, id = NEW, startDate = '2027-09-12') {
    listPeriodIds.mockResolvedValue(Object.keys(files))
    getPeriodFile.mockImplementation(async (requested) => ({
      json: files[requested],
      sha: 's',
    }))
    const { periods } = await loadPeriods()
    await periods.loadPeriodIds()
    return periods.newPeriodRefusal(id, startDate)
  }

  it('allows the first period', async () => {
    expect(await refusal({})).toBeUndefined()
  })

  it('accepts a start on the day the last period ends', async () => {
    expect(await refusal({ [LAST]: period(LAST) })).toBeUndefined()
  })

  it('refuses a start before the end of the last period', async () => {
    expect(await refusal({ [LAST]: period(LAST) }, NEW, '2027-09-11')).toBe('overlap')
  })

  it('refuses while the last period has no twelfth month', async () => {
    expect(await refusal({ [OLDER]: period(OLDER), [LAST]: period(LAST, { months: 11 }) })).toBe(
      'twelfth',
    )
  })

  it('refuses while any period is below schema 4', async () => {
    const files = { [OLDER]: period(OLDER, { schemaVersion: 3 }), [LAST]: period(LAST) }
    expect(await refusal(files)).toBe('upgrade')
  })

  it('refuses a name already listed, before any other reason', async () => {
    expect(await refusal({ [LAST]: period(LAST, { schemaVersion: 3 }) }, LAST)).toBe('exists')
  })

  it('throws when a period cannot be read', async () => {
    listPeriodIds.mockResolvedValue([LAST])
    getPeriodFile.mockRejectedValue(new Error('500'))
    const { periods } = await loadPeriods()
    await periods.loadPeriodIds()

    await expect(periods.newPeriodRefusal(NEW, '2027-09-12')).rejects.toThrow('500')
  })
})

describe('usePeriod, initializeNextMonth', () => {
  function elevenMonths() {
    const json = validPeriodJson()
    const months = json.months.slice(0, 11).map((m) => completeMonth(m.month))
    months[10].common.endDate = '2027-08-15'
    Object.assign(json, { months })
    return json
  }
  async function open(json: unknown) {
    getPeriodFile.mockImplementation(async (id) => {
      if (id === '2026-2027') return { json, sha: 'sha-1' }
      throw new NotFoundError()
    })
    const { usePeriod } = await loadPeriods()
    return openPeriod(usePeriod)
  }

  it('offers the next month once the last one is complete, and none when it is not', async () => {
    expect((await open(elevenMonths())).nextMonth.value).toBe('available')
    const incomplete = elevenMonths()
    incomplete.months[10].internet = {}
    expect((await open(incomplete)).nextMonth.value).toBe('incomplete')
  })

  it('offers nothing after the twelfth month', async () => {
    const twelve = validPeriodJson()
    twelve.months = twelve.months.map((m) => completeMonth(m.month))
    expect((await open(twelve)).nextMonth.value).toBe('none')
  })

  it('queues the new month as one patch, estimated when it is the twelfth', async () => {
    const period = await open(elevenMonths())

    await period.initializeNextMonth()

    const [patch] = enqueue.mock.calls.at(-1) as [{ month: string; field: string; value: unknown }]
    expect(patch.field).toBe('month')
    expect(patch.month).toBe('2027-08')
    const { common } = patch.value as { common: { estimated?: boolean; estimatedKeys?: string[] } }
    expect(common.estimatedKeys?.length).toBeGreaterThan(0)
    expect(common.estimated).toBeUndefined()
    expect(saveEstimate).not.toHaveBeenCalled()
    expect(period.file.value?.months).toHaveLength(12)
  })

  it('tells the failure and queues nothing when the previous period cannot be read', async () => {
    getPeriodFile.mockImplementation(async (id) => {
      if (id === '2026-2027') return { json: elevenMonths(), sha: 'sha-1' }
      throw new Error('network')
    })
    const { usePeriod } = await loadPeriods()
    const period = await openPeriod(usePeriod)
    enqueue.mockClear()

    await period.initializeNextMonth()

    expect(enqueue).not.toHaveBeenCalled()
  })

  it.each([
    ['2026-2027', '2025-2026'],
    ['2026-2026', '2025-2025'],
  ])('reads %s previous period as %s', async (id, previous) => {
    const json = elevenMonths()
    getPeriodFile.mockImplementation(async (requested) => {
      if (requested === id) return { json, sha: 'sha-1' }
      throw new NotFoundError()
    })
    const { usePeriod } = await loadPeriods()
    const period = await openPeriod(usePeriod, id)

    await period.initializeNextMonth()

    expect(getPeriodFile).toHaveBeenCalledWith(previous)
  })

  it('does not read the period itself as its previous one for an unusual id', async () => {
    getPeriodFile.mockResolvedValue({ json: elevenMonths(), sha: 'sha-1' })
    const { usePeriod } = await loadPeriods()
    const period = await openPeriod(usePeriod, '2026-2028')

    await period.initializeNextMonth()

    expect(getPeriodFile).toHaveBeenCalledTimes(1)
    expect(enqueue).toHaveBeenCalled()
  })

  it('offers nothing on a closed or a read-only period', async () => {
    const closed = { ...elevenMonths(), closedOn: '2027-10-11' }
    expect((await open(closed)).nextMonth.value).toBe('none')
    expect((await open({ ...elevenMonths(), schemaVersion: 1 })).nextMonth.value).toBe('none')
  })
})

describe('usePeriod, a schema 4 period (ADR 0015)', () => {
  const ID = '2026-09-14_2027-09-12'
  const PREVIOUS = '2025-09-14_2026-09-12'

  const schema4 = (id = ID, rest: Record<string, unknown> = {}) => ({
    ...validPeriodJson(id),
    schemaVersion: 4,
    ...rest,
  })

  function elevenMonths(id: string, rest: Record<string, unknown> = {}) {
    const json = schema4(id, rest)
    const months = json.months.slice(0, 11).map((m) => completeMonth(m.month))
    months[10].common.endDate = '2027-08-15'
    return Object.assign(json, { months })
  }

  async function open(id: string, json: unknown) {
    getPeriodFile.mockImplementation(async (requested) => {
      if (requested === id) return { json, sha: 'sha-1' }
      throw new NotFoundError()
    })
    const { usePeriod } = await loadPeriods()
    return openPeriod(usePeriod, id)
  }

  it('opens under its date-span id and is edited, saved as schema 4', async () => {
    const period = await open(ID, schema4())

    await period.setCell('2026-09', 'internet.billedAmount', 21)

    expect(period.status.value).toBe('ready')
    expect(period.isReadOnly.value).toBe(false)
    expect(enqueue).toHaveBeenCalledWith(expect.objectContaining({ period: ID }))
    expect(period.file.value?.schemaVersion).toBe(4)
  })

  it('opens a schema 3 file read-only until it is upgraded', async () => {
    const period = await open('2026-2027', { ...validPeriodJson(), schemaVersion: 3 })

    expect(period.problems.value).toEqual([{ code: 'schema-version' }])
    expect(period.file.value?.schemaVersion).toBe(3)
  })

  it.each(['2026-09-14_2027', '2026-09-14', '2026-2027_2027-09-12'])(
    'finds no period for the malformed id %s, without calling the proxy',
    async (id) => {
      const { usePeriod } = await loadPeriods()

      const period = await openPeriod(usePeriod, id)

      expect(period.status.value).toBe('not-found')
      expect(getPeriodFile).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['malformed', '2025'],
    ['empty', ''],
    ['null', null],
    ['its own id', ID],
  ])('is read-only when previousPeriodId is %s', async (_label, previousPeriodId) => {
    const period = await open(ID, schema4(ID, { previousPeriodId }))

    expect(period.status.value).toBe('ready')
    expect(period.problems.value).toEqual([{ code: 'previous-period-id' }])
    expect(getPeriodFile).toHaveBeenCalledTimes(1)
  })

  it.each([PREVIOUS, '2025-2026'])('accepts previousPeriodId %s', async (previousPeriodId) => {
    const period = await open(ID, schema4(ID, { previousPeriodId }))

    expect(period.isReadOnly.value).toBe(false)
  })

  it.each([
    ['the one named by previousPeriodId', ID, { previousPeriodId: PREVIOUS }, [PREVIOUS]],
    ['the year before for a file without the key', '2026-2027', {}, ['2025-2026']],
    ['none for a date-span file without the key', ID, {}, []],
  ])('reads as previous period %s', async (_label, id, rest, previous) => {
    const period = await open(id as string, elevenMonths(id as string, rest))

    await period.initializeNextMonth()

    expect(getPeriodFile.mock.calls.map(([requested]) => requested)).toEqual([id, ...previous])
    // The previous file is missing: the month is still added.
    expect(enqueue).toHaveBeenCalled()
  })

  it('takes the estimate from the previous period it names', async () => {
    const previous = schema4(PREVIOUS)
    previous.months = previous.months.map((m) => completeMonth(m.month))
    Object.assign(previous.months[11].waterConsumption, { mainMeter: 500 })
    getPeriodFile.mockImplementation(async (requested) => ({
      json: requested === ID ? elevenMonths(ID, { previousPeriodId: PREVIOUS }) : previous,
      sha: 's',
    }))
    const { usePeriod } = await loadPeriods()
    const period = await openPeriod(usePeriod, ID)

    await period.initializeNextMonth()

    // Eleventh month's index (1) plus the previous twelfth month's delta (500 - 0).
    expect(period.file.value?.months[11].waterConsumption.mainMeter).toBe(501)
  })
})
