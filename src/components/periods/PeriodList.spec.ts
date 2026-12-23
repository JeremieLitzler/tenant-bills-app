import { flushPromises, mount } from '@vue/test-utils'
import { validPeriodJson } from '@tests/helpers/periodFile'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const listPeriodIds = vi.fn<() => Promise<string[]>>()
const readPeriodIds = vi.fn<() => Promise<string[] | undefined>>()

const closedOn = new Set<string>()
const getPeriodFile = vi.fn(async (id: string) => ({
  json: {
    ...validPeriodJson(id),
    schemaVersion,
    landlordName: 'John and Mary',
    ...(closedOn.has(id) ? { closedOn: '2026-09-12' } : {}),
    months: validPeriodJson(id).months.slice(0, elevenMonths.has(id) ? 11 : monthCount),
  },
  sha: 'sha',
}))

const putPeriodFile = vi.fn(async () => 'sha')
let monthCount = 12
let schemaVersion = 4
const elevenMonths = new Set<string>()

vi.mock('@/sync/dataLocationCheck', () => ({ throwWhenDataLocationIsWrong: async () => {} }))
vi.mock('@/sync/periodsApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/sync/periodsApi')>()),
  listPeriodIds,
  getPeriodFile,
  putPeriodFile,
}))

// The cached period list is IndexedDB, which flushPromises does not wait for: no cache here.
vi.mock('@/sync/periodListCopy', () => ({
  savePeriodIds: async () => {},
  readPeriodIds,
  addPeriodId: async () => {},
}))

// Mounts the whole app at /, with the real router, session and period state.
async function mountApp() {
  document.cookie = 'gh_login=JeremieLitzler; Path=/'
  const { default: router } = await import('@/router')
  const { default: App } = await import('@/App.vue')
  await router.push('/')
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

beforeEach(() => {
  vi.resetModules()
  monthCount = 12
  schemaVersion = 4
  elevenMonths.clear()
  putPeriodFile.mockClear()
  listPeriodIds.mockReset()
  readPeriodIds.mockReset()
  readPeriodIds.mockResolvedValue(undefined)
  closedOn.clear()
  document.cookie = 'gh_login=; Path=/; Max-Age=0'
})

describe('PeriodList on the home page', () => {
  it('shows each period identifier with a link to it', async () => {
    listPeriodIds.mockResolvedValue(['2025-2026', '2026-2027'])

    const { wrapper } = await mountApp()

    // The tile's title is a stretched link covering the whole card, newest first.
    const links = wrapper.findAll('main a')
    expect(links.map((link) => link.text())).toEqual(['2026-2027', '2025-2026'])
    expect(links.map((link) => link.attributes('href'))).toEqual([
      '/periods/2026-2027',
      '/periods/2025-2026',
    ])
  })

  it('shows the status of each period from its own file', async () => {
    closedOn.add('2025-2026')
    elevenMonths.add('2026-2027')
    listPeriodIds.mockResolvedValue(['2025-2026', '2026-2027', '2027-2028'])

    const { wrapper } = await mountApp()

    await vi.waitFor(() => {
      const statuses = wrapper.findAll('[data-testid="period-status"]').map((s) => s.text())
      // Newest first: twelve months, eleven months, closed.
      expect(statuses).toEqual(['En clôture', 'En cours', 'Clôturée'])
    })
  })

  it('shows an empty list, not an error, when the periods folder is absent', async () => {
    listPeriodIds.mockResolvedValue([])

    const { wrapper } = await mountApp()

    expect(wrapper.find('[data-testid="periods-empty"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="periods-retry"]').exists()).toBe(false)
  })

  it('shows an error toast and a "Réessayer" button that loads the list again', async () => {
    listPeriodIds.mockRejectedValueOnce(new Error('500'))

    const { wrapper } = await mountApp()

    expect(wrapper.get('[data-testid="toast"]').text()).toContain('Impossible de charger')
    expect(wrapper.get('[data-testid="toast"]').attributes('role')).toBe('alert')
    listPeriodIds.mockResolvedValue(['2026-2027'])
    await wrapper.get('[data-testid="periods-retry"]').trigger('click')
    await flushPromises()

    expect(listPeriodIds).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-testid="periods-retry"]').exists()).toBe(false)
    expect(wrapper.get('main li h2').text()).toBe('2026-2027')
  })

  it('shows the cached list when offline, and reloads it once the network is back', async () => {
    readPeriodIds.mockResolvedValue(['2025-2026'])
    listPeriodIds.mockRejectedValue(new Error('offline'))
    const { wrapper } = await mountApp()
    const ids = () => wrapper.findAll('main li h2').map((el) => el.text())
    expect(ids()).toEqual(['2025-2026'])

    listPeriodIds.mockResolvedValue(['2025-2026', '2026-2027'])
    window.dispatchEvent(new Event('offline'))
    await flushPromises() // the watcher must see the offline state before the online one
    window.dispatchEvent(new Event('online'))
    await flushPromises()

    expect(ids()).toEqual(['2026-2027', '2025-2026'])
  })

  it('ends on the sign-in page, remembering the path, after a 401', async () => {
    const { UnauthorizedError } = await import('@/sync/periodsApi')
    listPeriodIds.mockRejectedValue(new UnauthorizedError())

    const { router } = await mountApp()

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/sign-in'))
    expect(router.currentRoute.value.query.redirect).toBe('/')
  })
})

describe('PeriodList with a misconfigured proxy', () => {
  it('shows an error toast with a Netlify link', async () => {
    const { MisconfiguredError } = await import('@/sync/periodsApi')
    listPeriodIds.mockRejectedValue(new MisconfiguredError())

    const { wrapper } = await mountApp()

    const notice = wrapper.get('[data-testid="toast"]')
    expect(notice.attributes('role')).toBe('alert')
    expect(notice.get('a').attributes('href')).toBe('https://app.netlify.com/')
    expect(notice.text()).not.toMatch(/DATA_|MisconfiguredError/)
  })
})

describe('PeriodList, "Nouvelle période"', () => {
  const button = (w: Awaited<ReturnType<typeof mountApp>>['wrapper']) =>
    w.get('[data-testid="new-period"]')

  it('is allowed without a previous period', async () => {
    listPeriodIds.mockResolvedValue([])
    const { wrapper } = await mountApp()
    expect(button(wrapper).attributes('disabled')).toBeUndefined()
  })

  it('is refused with the reason while the previous twelfth month does not exist', async () => {
    monthCount = 11
    listPeriodIds.mockResolvedValue(['2026-2027'])
    const { wrapper } = await mountApp()
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="new-period-reason"]').exists()).toBe(true),
    )
    expect(button(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="new-period-reason"]').text()).toContain('douzième mois')
  })

  it('creates the period from the form and opens it', async () => {
    listPeriodIds.mockResolvedValue(['2026-2027'])
    const { wrapper, router } = await mountApp()
    await vi.waitFor(() => expect(button(wrapper).attributes('disabled')).toBeUndefined())
    await button(wrapper).trigger('click')
    await wrapper.get('input[name="tenantName"]').setValue('Jane Smith')
    await wrapper.get('input[name="landlordName"]').setValue('John and Mary')
    await wrapper.get('input[name="monthlyTenantBillAdvance"]').setValue('80')
    await wrapper.get('input[name="startDate"]').setValue('2027-09-14')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const [id, content, sha, message] = putPeriodFile.mock.calls[0] as unknown as string[]
    const name = '2027-09-14_2028-09-15'
    expect([id, sha, message]).toEqual([name, undefined, `data(${name}): create period`])
    expect(JSON.parse(content)).toMatchObject({
      schemaVersion: 4,
      periodName: name,
      previousPeriodId: '2026-2027',
      landlordName: 'John and Mary',
    })
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe(`/periods/${name}`))
  })

  it('starts the form with the landlord name of the previous period (#243)', async () => {
    listPeriodIds.mockResolvedValue(['2026-2027'])
    const { wrapper } = await mountApp()
    await vi.waitFor(() => expect(button(wrapper).attributes('disabled')).toBeUndefined())
    await button(wrapper).trigger('click')
    expect(wrapper.get<HTMLInputElement>('input[name="landlordName"]').element.value).toBe(
      'John and Mary',
    )
  })

  it('refuses an existing period with a toast, and does not open it', async () => {
    const { PeriodExistsError } = await import('@/sync/periodsApi')
    putPeriodFile.mockRejectedValueOnce(new PeriodExistsError())
    listPeriodIds.mockResolvedValue([])
    const { wrapper, router } = await mountApp()
    await button(wrapper).trigger('click')
    await wrapper.get('input[name="tenantName"]').setValue('Jane')
    await wrapper.get('input[name="landlordName"]').setValue('John')
    await wrapper.get('input[name="monthlyTenantBillAdvance"]').setValue('80')
    await wrapper.get('input[name="startDate"]').setValue('2026-09-15')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[data-testid="toast"]').text()).toContain('existe déjà')
    expect(router.currentRoute.value.path).toBe('/')
  })

  async function fillAndSubmit(
    wrapper: Awaited<ReturnType<typeof mountApp>>['wrapper'],
    date: string,
    advance = '80',
  ) {
    await button(wrapper).trigger('click')
    await wrapper.get('input[name="tenantName"]').setValue('Jane')
    await wrapper.get('input[name="landlordName"]').setValue('John')
    await wrapper.get('input[name="monthlyTenantBillAdvance"]').setValue(advance)
    await wrapper.get('input[name="startDate"]').setValue(date)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }

  it('names the wrong field in the toast', async () => {
    listPeriodIds.mockResolvedValue([])
    const { wrapper } = await mountApp()
    await fillAndSubmit(wrapper, '2026-09-15', '0')
    expect(wrapper.get('[data-testid="toast"]').text()).toContain('acompte mensuel')
    expect(putPeriodFile).not.toHaveBeenCalled()
  })

  it('points to /upgrade while a period is below schema 4', async () => {
    schemaVersion = 3
    listPeriodIds.mockResolvedValue(['2026-2027'])
    const { wrapper } = await mountApp()
    await vi.waitFor(() => expect(button(wrapper).attributes('disabled')).toBeUndefined())
    await fillAndSubmit(wrapper, '2027-09-14')
    expect(wrapper.get('[data-testid="toast"]').text()).toContain('/upgrade')
    expect(putPeriodFile).not.toHaveBeenCalled()
  })

  it('hints that the advance cannot be suggested when the previous figures are incomplete', async () => {
    listPeriodIds.mockResolvedValue(['2026-2027'])
    const { wrapper } = await mountApp()
    await vi.waitFor(() => expect(button(wrapper).attributes('disabled')).toBeUndefined())
    await button(wrapper).trigger('click')
    expect(wrapper.find('[data-testid="new-period-prefill-hint"]').exists()).toBe(true)
  })

  it('says it is checking while the list loads, with the button disabled', async () => {
    listPeriodIds.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountApp()
    expect(wrapper.get('[data-testid="new-period-checking"]').text()).toContain('Vérification')
    expect(button(wrapper).attributes('disabled')).toBeDefined()
  })
})
