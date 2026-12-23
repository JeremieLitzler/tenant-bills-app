import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UPGRADE_FIELD } from '@/domain/applyPatch'

import { validPeriodJson } from '@tests/helpers/periodFile'

const getPeriodFile = vi.fn<(id: string) => Promise<{ json: unknown; sha: string }>>()
const listPeriodIds = vi.fn<() => Promise<string[]>>()
const enqueuePatch = vi.fn<(patch: unknown) => Promise<void>>(async () => {})

vi.mock('@/sync/dataLocationCheck', () => ({ throwWhenDataLocationIsWrong: async () => {} }))
vi.mock('@/sync/periodsApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/sync/periodsApi')>()),
  getPeriodFile,
  getPeriodSha: async () => 's',
  listPeriodIds,
}))
vi.mock('@/sync/periodCopies', () => ({
  savePeriodCopy: async () => {},
  readPeriodCopy: async () => undefined,
}))
vi.mock('@/sync/periodListCopy', () => ({
  savePeriodIds: async () => {},
  addPeriodId: async () => {},
}))
vi.mock('@/sync/estimateCopies', () => ({ readEstimate: async () => undefined }))
vi.mock('@/sync/patchQueue', () => ({ enqueuePatch, listPatches: async () => [] }))
vi.mock('@/sync/drainQueue', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/sync/drainQueue')>()),
  drainQueue: async () => new Map(),
}))

async function openApp(path: string) {
  document.cookie = 'gh_login=JeremieLitzler; Path=/'
  const { default: router } = await import('@/router')
  const { default: App } = await import('@/App.vue')
  await router.push(path)
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [router] } })
  return { wrapper, router }
}

beforeEach(() => {
  vi.resetModules()
  getPeriodFile.mockReset()
  enqueuePatch.mockClear()
  listPeriodIds.mockReset()
  document.cookie = 'gh_login=; Path=/; Max-Age=0'
})

describe('/upgrade page', () => {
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
