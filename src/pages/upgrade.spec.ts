import { flushPromises, mount } from '@vue/test-utils'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { UPGRADE_FIELD } from '@/domain/applyPatch'
import { fr } from '@/i18n/fr'

import { validPeriodJson } from '@tests/helpers/periodFile'

const getPeriodFile = vi.fn<(id: string) => Promise<{ json: unknown; sha: string }>>()
const listPeriodIds = vi.fn<() => Promise<string[]>>()
const enqueuePatch = vi.fn<(patch: unknown) => Promise<void>>(async () => {})

async function openApp(path: string) {
  document.cookie = 'gh_login=JeremieLitzler; Path=/'
  const { default: router } = await import('@/router')
  const { default: App } = await import('@/App.vue')
  await router.push(path)
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [router] } })
  return { wrapper, router }
}

// The page tests below run on mocked sync modules; the schema 3 to 4 ones on the real ones.
function mockSync() {
  beforeEach(() => {
    vi.doMock('@/sync/dataLocationCheck', () => ({ throwWhenDataLocationIsWrong: async () => {} }))
    vi.doMock('@/sync/periodsApi', async (importOriginal) => ({
      ...(await importOriginal<typeof import('@/sync/periodsApi')>()),
      getPeriodFile,
      getPeriodSha: async () => 's',
      listPeriodIds,
    }))
    vi.doMock('@/sync/periodCopies', () => ({
      savePeriodCopy: async () => {},
      readPeriodCopy: async () => undefined,
    }))
    vi.doMock('@/sync/periodListCopy', () => ({
      savePeriodIds: async () => {},
      addPeriodId: async () => {},
    }))
    vi.doMock('@/sync/estimateCopies', () => ({ readEstimate: async () => undefined }))
    vi.doMock('@/sync/patchQueue', () => ({ enqueuePatch, listPatches: async () => [] }))
    vi.doMock('@/sync/drainQueue', async (importOriginal) => ({
      ...(await importOriginal<typeof import('@/sync/drainQueue')>()),
      drainQueue: async () => new Map(),
    }))
    getPeriodFile.mockReset()
    enqueuePatch.mockClear()
    listPeriodIds.mockReset()
  })

  afterEach(() => {
    vi.doUnmock('@/sync/dataLocationCheck')
    vi.doUnmock('@/sync/periodsApi')
    vi.doUnmock('@/sync/periodCopies')
    vi.doUnmock('@/sync/periodListCopy')
    vi.doUnmock('@/sync/estimateCopies')
    vi.doUnmock('@/sync/patchQueue')
    vi.doUnmock('@/sync/drainQueue')
  })
}

beforeEach(() => {
  vi.resetModules()
  document.cookie = 'gh_login=; Path=/; Max-Age=0'
})

describe('/upgrade page', () => {
  mockSync()

  it('lists the open v2 periods, queues one patch each, then opens the home page with a toast', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026', '2026-2027'])
    getPeriodFile.mockImplementation(async (id) => ({
      json: { ...validPeriodJson(id), schemaVersion: 2 },
      sha: 's',
    }))
    const { wrapper, router } = await openApp('/')
    await flushPromises()
    await router.push('/upgrade')
    await flushPromises()

    expect(wrapper.get('[data-testid="upgrade-list"]').text()).toContain('2025-2026 et 2026-2027')
    await wrapper.get('[data-testid="upgrade-button"]').trigger('click')
    await flushPromises()

    expect(enqueuePatch).toHaveBeenCalledTimes(2)
    expect(enqueuePatch).toHaveBeenCalledWith(
      expect.objectContaining({ period: '2025-2026', month: null, field: UPGRADE_FIELD }),
    )
    expect(router.currentRoute.value.path).toBe('/')
    expect(wrapper.text()).toContain('Les périodes sont mises à jour.')
  })

  it('says a v2 period with another problem cannot be upgraded yet, and queues nothing for it', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026'])
    getPeriodFile.mockImplementation(async (id) => {
      const json = { ...validPeriodJson(id), schemaVersion: 2 }
      Object.assign(json.months[0].waterConsumption, { mainMeter: 1.5 }) // breaks the water-index rule
      return { json, sha: 's' }
    })
    const { wrapper, router } = await openApp('/')
    await flushPromises()
    await router.push('/upgrade')
    await flushPromises()

    expect(wrapper.get('[data-testid="upgrade-blocked"]').text()).toContain('2025-2026')
    expect(wrapper.find('[data-testid="upgrade-button"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="upgrade-up-to-date"]').exists()).toBe(false)
  })

  it('says everything is up to date, with a link home, when no period needs the upgrade', async () => {
    listPeriodIds.mockResolvedValue([])
    const { wrapper } = await openApp('/upgrade')
    await flushPromises()

    expect(wrapper.get('[data-testid="upgrade-up-to-date"]').text()).toBe(
      'Toutes les périodes sont à jour',
    )
    expect(wrapper.get('[data-testid="upgrade-home"]').attributes('href')).toBe('/')
  })
})

describe('upgrade banner', () => {
  mockSync()

  const v2 = async (id: string) => ({
    json: { ...validPeriodJson(id), schemaVersion: 2 },
    sha: 's',
  })
  const banner = '[data-testid="upgrade-banner"]'

  it('shows on the home page holding an open v2 period, with a status role and a link to /upgrade', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026'])
    getPeriodFile.mockImplementation(v2)
    const { wrapper } = await openApp('/')
    await flushPromises()

    expect(wrapper.get(banner).attributes('role')).toBe('status')
    expect(wrapper.get(banner).get('a').attributes('href')).toBe('/upgrade')
  })

  it('counts the periods when there are several', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026', '2026-2027'])
    getPeriodFile.mockImplementation(v2)
    const { wrapper } = await openApp('/')
    await flushPromises()

    expect(wrapper.get(banner).text()).toContain('2 périodes doivent')
  })

  it('shows after an open v2 period page loads', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026'])
    getPeriodFile.mockImplementation(v2)
    const { wrapper } = await openApp('/periods/2025-2026')
    await flushPromises()

    expect(wrapper.find(banner).exists()).toBe(true)
  })

  it('is hidden on /upgrade', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026'])
    getPeriodFile.mockImplementation(v2)
    const { wrapper, router } = await openApp('/')
    await flushPromises()
    await router.push('/upgrade')
    await flushPromises()

    expect(wrapper.find(banner).exists()).toBe(false)
  })

  it('stays once the v2 upgrade is queued: the period still needs the next step', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026'])
    getPeriodFile.mockImplementation(v2)
    const { wrapper, router } = await openApp('/')
    await flushPromises()
    await router.push('/upgrade')
    await flushPromises()
    await wrapper.get('[data-testid="upgrade-button"]').trigger('click')
    await flushPromises()

    expect(enqueuePatch).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.path).toBe('/')
    expect(wrapper.find(banner).exists()).toBe(true)
  })

  it('stays hidden on a deep link to a v3 period until the home page lists an open v2 period', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026', '2026-2027'])
    getPeriodFile.mockImplementation(async (id) =>
      id === '2025-2026' ? v2(id) : { json: validPeriodJson(id), sha: 's' },
    )
    const { wrapper, router } = await openApp('/periods/2026-2027')
    await flushPromises()
    expect(wrapper.find(banner).exists()).toBe(false)

    await router.push('/')
    await flushPromises()
    expect(wrapper.find(banner).exists()).toBe(true)
  })
})

// The schema 3 to 4 step, driven against an in-memory data proxy.
const OLD_1 = '2025-2026'
const OLD_2 = '2026-2027'
const NEW_1 = '2025-09-14_2026-09-12'
const NEW_2 = '2026-09-14_2027-09-12'

type Json = Record<string, unknown> & { months: { common: Record<string, unknown> }[] }

// path (under the data repo) > content (JSON text or picture bytes) and SHA.
let repo: Map<string, { content: string; sha: string }>
let commits: string[]
let writesBeforeFailure = Infinity

// The SHA follows the content, as a git blob SHA does.
const put = (path: string, content: string) => repo.set(path, { content, sha: `sha:${content}` })
// ASCII only, so atob and btoa do.
const encode = btoa
const decode = atob
const read = (path: string) => JSON.parse(decode(repo.get(path)!.content)) as Json

function answer(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), { status })
}

async function proxy(url: string, init?: RequestInit): Promise<Response> {
  if (url.includes('github-data-check')) return answer(200)
  if (!init?.method) {
    const path = new URL(url, 'http://app').searchParams.get('path')!
    const file = repo.get(path)
    if (file) {
      return path.endsWith('.jpg') ? new Response(decode(file.content)) : answer(200, file)
    }
    const entries = [...repo]
      .filter(([key]) => key.startsWith(`${path}/`))
      .map(([key, { sha }]) => ({ name: key.slice(path.length + 1), type: 'file', sha }))
    return entries.length ? answer(200, entries) : answer(404)
  }
  const { path, message, content, sha } = JSON.parse(init.body as string)
  if (writesBeforeFailure-- === 0) throw new TypeError('network')
  if (repo.has(path) && repo.get(path)!.sha !== sha) return answer(sha ? 409 : 422)
  commits.push(`${init.method} ${path} ${message}`)
  if (init.method === 'DELETE') {
    if (!repo.delete(path)) return answer(404)
    return answer(200)
  }
  put(path, content)
  return answer(200, { content: { sha: repo.get(path)!.sha } })
}

function periodFile(id: string, start: string, overrides: Record<string, unknown> = {}): Json {
  const json = { ...validPeriodJson(id), schemaVersion: 3, ...overrides } as unknown as Json
  json.months[0].common.startDate = start
  return json
}

const seed = (id: string, json: Json) => put(`periods/${id}.json`, encode(JSON.stringify(json)))
const picture = (id: string, meter: string) =>
  put(`period-attachments/${id}/${meter}.jpg`, encode(`${id} ${meter}`))

function seedTwoPeriods() {
  const closed = periodFile(OLD_1, '2025-09-14', { closedOn: '2026-10-01' })
  closed.months[11].common.endDate = '2026-09-12'
  seed(OLD_1, closed)
  const open = periodFile(OLD_2, '2026-09-14')
  open.months = open.months.slice(0, 4)
  seed(OLD_2, open)
  picture(OLD_1, 'electricity')
  picture(OLD_1, 'softened-water')
  picture(OLD_1, 'non-softened-water')
  picture(OLD_2, 'electricity')
}

type Wrapper = Awaited<ReturnType<typeof openApp>>['wrapper']

const button = '[data-testid="upgrade-v4-button"]'
const confirmBox = '[data-testid="upgrade-v4-confirm"]'
const banner = '[data-testid="upgrade-banner"]'

async function openStep(path = '/upgrade') {
  const app = await openApp(path)
  if (path !== '/upgrade') {
    await flushPromises()
    await app.router.push('/upgrade')
  }
  await vi.waitFor(() => expect(app.wrapper.find(confirmBox).exists()).toBe(true))
  return app
}

async function run(wrapper: Wrapper) {
  await wrapper.get(confirmBox).setValue(true)
  await wrapper.get(button).trigger('click')
}

const finished = (router: Awaited<ReturnType<typeof openApp>>['router']) =>
  vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'))

const paths = () => [...repo.keys()].sort()

const UPGRADED_PATHS = [
  `period-attachments/${NEW_1}/electricity.jpg`,
  `period-attachments/${NEW_1}/non-softened-water.jpg`,
  `period-attachments/${NEW_1}/softened-water.jpg`,
  `period-attachments/${NEW_2}/electricity.jpg`,
  `periods/${NEW_1}.json`,
  `periods/${NEW_2}.json`,
]

function expectUpgraded(before: Map<string, { content: string }>) {
  expect(paths()).toEqual(UPGRADED_PATHS)
  const first = read(`periods/${NEW_1}.json`)
  const old = JSON.parse(decode(before.get(`periods/${OLD_1}.json`)!.content))
  expect(first).toEqual({ ...old, schemaVersion: 4, periodName: NEW_1, landlordName: '' })
  expect(first).not.toHaveProperty('previousPeriodId')
  expect(read(`periods/${NEW_2}.json`)).toMatchObject({
    schemaVersion: 4,
    periodName: NEW_2,
    previousPeriodId: NEW_1,
  })
  expect(decode(repo.get(`period-attachments/${NEW_1}/softened-water.jpg`)!.content)).toBe(
    `${OLD_1} softened-water`,
  )
}

describe('/upgrade, schema 3 to 4', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.stubGlobal('fetch', vi.fn(proxy))
    repo = new Map()
    commits = []
    writesBeforeFailure = Infinity
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists both periods, renames them and their pictures in one click, oldest first', async () => {
    seedTwoPeriods()
    const before = new Map(repo)
    const { wrapper, router } = await openStep()

    expect(wrapper.get('[data-testid="upgrade-v4-list"]').text()).toContain(
      '2025-2026 et 2026-2027',
    )
    expect(wrapper.get(button).attributes('disabled')).toBeDefined()
    await run(wrapper)
    await finished(router)

    expectUpgraded(before)
    const NEW = 'chore(schema-upgrade): add new v4 file'
    const GONE = 'chore(schema-upgrade): discontinue v3 file'
    const ADD = 'chore(schema-upgrade): add moved meter picture'
    const DROP = 'chore(schema-upgrade): discontinue moved meter picture'
    expect(commits).toEqual([
      `PUT periods/${NEW_1}.json ${NEW}`,
      `PUT period-attachments/${NEW_1}/electricity.jpg ${ADD}`,
      `PUT period-attachments/${NEW_1}/softened-water.jpg ${ADD}`,
      `PUT period-attachments/${NEW_1}/non-softened-water.jpg ${ADD}`,
      `DELETE period-attachments/${OLD_1}/electricity.jpg ${DROP}`,
      `DELETE period-attachments/${OLD_1}/softened-water.jpg ${DROP}`,
      `DELETE period-attachments/${OLD_1}/non-softened-water.jpg ${DROP}`,
      `DELETE periods/${OLD_1}.json ${GONE}`,
      `PUT periods/${NEW_2}.json ${NEW}`,
      `PUT period-attachments/${NEW_2}/electricity.jpg ${ADD}`,
      `DELETE period-attachments/${OLD_2}/electricity.jpg ${DROP}`,
      `DELETE periods/${OLD_2}.json ${GONE}`,
    ])
    expect(wrapper.text()).toContain(fr.upgrade.done)
    expect(wrapper.find(banner).exists()).toBe(false)
  })

  // Twelve writes in all: stop before each one in turn, then click again.
  it.each(Array.from({ length: 12 }, (_, i) => i))(
    'is finished by a second click after %i writes',
    async (writes) => {
      seedTwoPeriods()
      const before = new Map(repo)
      const { wrapper, router } = await openStep()
      writesBeforeFailure = writes
      await run(wrapper)
      await vi.waitFor(() => expect(wrapper.text()).toContain(fr.upgrade.v4.failed))

      writesBeforeFailure = Infinity
      await wrapper.get(button).trigger('click')
      await finished(router)

      expectUpgraded(before)
      expect(commits).toHaveLength(12)
    },
  )

  it.each([
    [
      'file changed',
      1,
      () => seed(OLD_1, periodFile(OLD_1, '2025-09-14', { landlordName: 'Jane' })),
    ],
    ['picture was replaced', 2, () => put(`period-attachments/${OLD_1}/electricity.jpg`, 'bmV3')],
  ])('stops and deletes nothing when the old %s between two runs', async (_, writes, change) => {
    seedTwoPeriods()
    const { wrapper } = await openStep()
    writesBeforeFailure = writes
    await run(wrapper)
    await vi.waitFor(() => expect(wrapper.text()).toContain(fr.upgrade.v4.failed))

    writesBeforeFailure = Infinity
    change()
    const before = paths()
    await wrapper.get(button).trigger('click')

    await vi.waitFor(() => expect(wrapper.text()).toContain(fr.upgrade.v4.mismatch(OLD_1)))
    expect(paths()).toEqual(before)
    expect(commits).toHaveLength(writes)
  })

  it('removes what the device keeps under the old ids, and the old address is not found', async () => {
    seedTwoPeriods()
    const { wrapper, router } = await openStep(`/periods/${OLD_2}`)
    const { saveEstimate, readEstimate } = await import('@/sync/estimateCopies')
    const { readPeriodCopy } = await import('@/sync/periodCopies')
    const { readPeriodIds } = await import('@/sync/periodListCopy')
    await saveEstimate(OLD_2, '2027-08', { a: 1 })
    expect(await readPeriodCopy(OLD_2)).toBeDefined()

    await run(wrapper)
    await finished(router)

    expect(await readPeriodCopy(OLD_2)).toBeUndefined()
    expect(await readEstimate(OLD_2, '2027-08')).toBeUndefined()
    expect(await readPeriodIds()).toEqual([NEW_1, NEW_2])
    await router.push(`/periods/${OLD_2}`)
    await vi.waitFor(() => expect(wrapper.text()).toContain(fr.period.notFound(OLD_2)))
  })

  it('removes the copies of an old id already gone from the data repo when the page opens', async () => {
    seed(NEW_1, periodFile(NEW_1, '2025-09-14', { schemaVersion: 4 }))
    const { savePeriodCopy, readPeriodCopy } = await import('@/sync/periodCopies')
    await savePeriodCopy({ id: OLD_1, json: {}, sha: 's' })
    await openApp('/upgrade')

    await vi.waitFor(async () => expect(await readPeriodCopy(OLD_1)).toBeUndefined())
  })

  it('takes the end date from the rule when the twelfth month has no valid end date', async () => {
    seed(OLD_1, periodFile(OLD_1, '2027-01-01'))
    const { wrapper, router } = await openStep()
    await run(wrapper)
    await finished(router)

    expect(paths()).toEqual(['periods/2027-01-01_2028-01-15.json'])
  })

  it.each([
    ['has no start date', () => seed(OLD_1, periodFile(OLD_1, ''))],
    ['breaks another rule', () => seed(OLD_1, periodFile(OLD_1, '2025-09-14', { closedOn: 'no' }))],
    ['cannot be loaded', () => put(`periods/${OLD_1}.json`, encode('not json'))],
  ])('does not start when a period file %s', async (_, seedBad) => {
    seed(OLD_2, periodFile(OLD_2, '2026-09-14'))
    seedBad()
    const { wrapper } = await openStep()
    await run(wrapper)

    await vi.waitFor(() => expect(wrapper.text()).toContain(fr.upgrade.v4.badFile(OLD_1)))
    expect(commits).toEqual([])
  })

  it('does not start when two old files would get the same new name, and says so', async () => {
    seed(OLD_1, periodFile(OLD_1, '2025-09-14'))
    seed(OLD_2, periodFile(OLD_2, '2025-09-14'))
    const { wrapper } = await openStep()
    await run(wrapper)

    await vi.waitFor(() => expect(wrapper.text()).toContain(fr.upgrade.v4.clash(OLD_2)))
    expect(commits).toEqual([])
  })

  it('does not start while a patch is pending', async () => {
    seedTwoPeriods()
    const { wrapper } = await openStep()
    const { enqueuePatch } = await import('@/sync/patchQueue')
    await enqueuePatch({ period: OLD_2, month: null, field: 'landlordName', value: 'x' })
    await run(wrapper)

    await vi.waitFor(() => expect(wrapper.text()).toContain(fr.upgrade.v4.pending))
    expect(commits).toEqual([])
  })

  it('sends a patch queued for an open v3 period before the new version, then upgrades', async () => {
    seedTwoPeriods()
    const { enqueuePatch } = await import('@/sync/patchQueue')
    await enqueuePatch({ period: OLD_2, month: null, field: 'landlordName', value: 'Jane' })
    const { wrapper, router } = await openStep()
    await vi.waitFor(() =>
      expect(read(`periods/${OLD_2}.json`)).toMatchObject({
        schemaVersion: 3,
        landlordName: 'Jane',
      }),
    )
    await run(wrapper)
    await finished(router)

    expect(read(`periods/${NEW_2}.json`).landlordName).toBe('Jane')
  })

  it('is disabled offline, with a message', async () => {
    seedTwoPeriods()
    const { wrapper } = await openStep()
    await wrapper.get(confirmBox).setValue(true)
    window.dispatchEvent(new Event('offline'))
    await flushPromises()

    expect(wrapper.get(button).attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain(fr.upgrade.v4.offline)
    window.dispatchEvent(new Event('online'))
  })

  it('is not offered while a closed v2 period remains, which the page names', async () => {
    seedTwoPeriods()
    seed(
      '2024-2025',
      periodFile('2024-2025', '2024-09-14', {
        schemaVersion: 2,
        closedOn: '2025-10-01',
      }),
    )
    const { wrapper } = await openApp('/upgrade')

    await vi.waitFor(() =>
      expect(wrapper.get('[data-testid="upgrade-v2-closed"]').text()).toContain('2024-2025'),
    )
    await vi.waitFor(() =>
      expect(wrapper.get('[data-testid="upgrade-v2-closed"]').attributes('role')).toBe('status'),
    )
    expect(wrapper.find(button).exists()).toBe(false)
  })

  it('shows the banner on a closed v3 period', async () => {
    seed(OLD_1, periodFile(OLD_1, '2025-09-14', { closedOn: '2026-10-01' }))
    const { wrapper } = await openApp(`/periods/${OLD_1}`)

    await vi.waitFor(() => expect(wrapper.find(banner).exists()).toBe(true))
  })
})
