import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { computePeriodFigures } from '@/domain/periodFigures'
import { completeMonth, validPeriodJson } from '@tests/helpers/periodFile'
import SettlementView from './SettlementView.vue'
import { formatValue } from './periodLines'

const getPeriodFile = vi.hoisted(() => vi.fn())
vi.mock('@/sync/dataLocationCheck', () => ({ throwWhenDataLocationIsWrong: async () => {} }))
vi.mock('@/sync/periodsApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/sync/periodsApi')>()),
  getPeriodFile,
}))
vi.mock('@/sync/patchQueue', () => ({ enqueuePatch: vi.fn(), listPatches: async () => [] }))
vi.mock('@/sync/periodCopies', () => ({
  savePeriodCopy: async () => {},
  readPeriodCopy: async () => undefined,
}))
vi.mock('@/sync/drainQueue', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/sync/drainQueue')>()),
  drainQueue: async () => new Map(),
}))

// The period state is shared by the module, so every test opens its own period.
let nextYear = 2030
const nextPeriodId = () => `${nextYear}-${++nextYear}`

// The back button is a router link.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { template: '<i />' } }],
})

const euros = (value: number) => formatValue('money', value)

// A period of twelve complete months: the tenant owes 20 € of internet a month.
async function openSettlement(
  edit: (json: ReturnType<typeof validPeriodJson> & Record<string, unknown>) => void = () => {},
  options: { complete?: boolean; advance?: number; heatPump?: number } = {},
) {
  const { complete = true, advance = 0, heatPump = 5 } = options
  const periodId = nextPeriodId()
  const json = validPeriodJson(periodId) as ReturnType<typeof validPeriodJson> &
    Record<string, unknown>
  if (complete) {
    json.months = json.months.map(({ month }) => {
      const entry = completeMonth(month)
      entry.common.tenantBillAdvance = advance
      entry.heatPumpMaintenance.billedAmount = heatPump
      return entry
    }) as never
  }
  edit(json)
  getPeriodFile.mockResolvedValue({ json, sha: 's' })
  const wrapper = mount(SettlementView, { props: { periodId }, global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, totals: computePeriodFigures(json as never).totals }
}

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.resetModules()
  getPeriodFile.mockReset()
})

describe('Situation comptable', () => {
  it('titles a date-span period with its readable label', async () => {
    const { wrapper } = await openSettlement((json) => (json.periodName = '2026-09-14_2027-09-12'))
    expect(wrapper.text()).toContain('14/09/2026 - 12/09/2027')
    expect(wrapper.text()).not.toContain('2026-09-14_2027-09-12')
  })

  it('shows the months not yet initialised as ghost columns up to twelve', async () => {
    const { wrapper } = await openSettlement((json) => {
      json.months = json.months.slice(0, 4)
    })
    expect(wrapper.findAll('thead [data-testid="ghost-month"]')).toHaveLength(8)
    // Label, total and the four months: the ghosts are not counted.
    expect(wrapper.get('[data-testid="settlement-table"] table').attributes('aria-colcount')).toBe(
      '6',
    )
  })

  it('is labelled provisoire before the twelfth month exists, with no banner', async () => {
    const { wrapper } = await openSettlement(undefined, { complete: false })
    expect(wrapper.get('[data-testid="settlement-state"]').text()).toContain('provisoire')
    expect(wrapper.find('[data-testid="twelfth-month-banner"]').exists()).toBe(false)
  })

  it('says Régularisation estimée while the twelfth month is estimated', async () => {
    const { wrapper } = await openSettlement((json) => {
      ;(json.months[11].common as { estimatedKeys?: string[] }).estimatedKeys = [
        'waterConsumption.mainMeter',
      ]
    })
    expect(wrapper.get('[data-testid="settlement-state"]').text()).toContain(
      'Régularisation estimée',
    )
    expect(wrapper.get('[data-testid="next-advance"]').text()).toContain('€')
    expect(wrapper.find('[data-testid="twelfth-month-banner"]').exists()).toBe(false)
  })

  it('shows the twelfth month banner once the twelfth month is read and the period is open', async () => {
    const { wrapper } = await openSettlement()
    expect(wrapper.get('[data-testid="twelfth-month-banner"]').text()).toContain('dernier relevé')
  })

  it('is final with its closing date and no banner once closed', async () => {
    const { wrapper } = await openSettlement((json) => (json.closedOn = '2027-09-05'))
    expect(wrapper.get('[data-testid="settlement-state"]').text()).toContain(
      'définitive, clôturée le 05/09/2027',
    )
    expect(wrapper.find('[data-testid="twelfth-month-banner"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="settlement-to-form"]').exists()).toBe(false)
  })

  it('offers the month form while the period is open', async () => {
    const { wrapper } = await openSettlement()
    expect(wrapper.find('[data-testid="settlement-to-form"]').exists()).toBe(true)
  })

  it('says the landlord owes the tenant when the advances exceed the shares', async () => {
    const { wrapper, totals } = await openSettlement(undefined, { advance: 1000 })
    expect(totals.balance).toBeGreaterThan(0)
    expect(wrapper.get('[data-testid="settlement-direction"]').text()).toBe(
      `Le bailleur doit au locataire ${euros(totals.balance!)}`,
    )
  })

  it('says the tenant owes the landlord when the shares exceed the advances', async () => {
    const { wrapper, totals } = await openSettlement(undefined, { advance: 0 })
    expect(totals.balance).toBeLessThan(0)
    expect(wrapper.get('[data-testid="settlement-direction"]').text()).toBe(
      `Le locataire doit au bailleur ${euros(-totals.balance!)}`,
    )
  })

  it('says the tenant owes the landlord 0,00 € for a zero balance', async () => {
    // One month's advance equal to the exact tenant shares cancels them.
    const { wrapper, totals } = await openSettlement((json) => {
      json.months[0].common.tenantBillAdvance = computePeriodFigures(
        json as never,
      ).totals.totalTenantShares!
    })
    expect(totals.settlementAmount).toBe(0)
    expect(wrapper.get('[data-testid="settlement-direction"]').text()).toBe(
      'Le locataire doit au bailleur 0,00\u00a0€',
    )
  })

  it('shows the next advance rounded up to the euro with the exact average', async () => {
    const { wrapper, totals } = await openSettlement()
    const text = wrapper.get('[data-testid="next-advance"]').text()
    expect(text).toContain(euros(totals.nextAdvance!))
    expect(text).toContain(`moyenne exacte : ${euros(totals.averageAdvance!)}`)
    expect(totals.nextAdvance).toBe(Math.ceil(Math.round(totals.totalTenantShares! * 100) / 1200))
  })

  it('shows the heat pump maintenance among the sections and in the total', async () => {
    const { wrapper, totals } = await openSettlement()
    const section = wrapper.get('[data-testid="settlement-heatPumpMaintenance"]')
    expect(section.get('[data-testid="section-total"]').text()).toBe(euros(60))
    expect(section.findAll('td')).toHaveLength(13)
    expect(totals.heatPumpMaintenanceTenant).toBe(60)
    expect(wrapper.get('[data-testid="total-tenant-shares"]').text()).toBe(
      euros(totals.totalTenantShares!),
    )
  })

  it('counts an incomplete month as 0 and warns that the balance is provisional', async () => {
    const { wrapper } = await openSettlement(undefined, { complete: false })
    expect(wrapper.get('[data-testid="balance"]').text()).not.toContain('—')
    expect(wrapper.get('[data-testid="settlement-direction"]').text()).not.toBe('—')
    expect(wrapper.get('[data-testid="provisional-note"]').text()).toBe(
      'Valeur provisoire, car les saisies du mois sont incomplètes.',
    )
    expect(wrapper.find('[data-testid="provisional-warning"]').exists()).toBe(false)
  })

  it('shows no warning when every month is complete', async () => {
    const { wrapper } = await openSettlement()
    expect(wrapper.find('[data-testid="provisional-note"]').exists()).toBe(false)
  })

  it('has a back button to the period', async () => {
    const { wrapper } = await openSettlement()
    expect(wrapper.get('[data-testid="settlement-back"]').attributes('href')).toMatch(
      /^\/periods\/20\d\d-20\d\d$/,
    )
  })

  it('links to the print route of the period', async () => {
    const { wrapper } = await openSettlement()
    expect(wrapper.get('[data-testid="settlement-print-link"]').attributes('href')).toMatch(
      /^\/periods\/20\d\d-20\d\d\/print$/,
    )
  })

  it('links to the form on the last month of the period', async () => {
    const { wrapper } = await openSettlement()
    expect(wrapper.get('[data-testid="settlement-to-form"]').attributes('href')).toMatch(
      /^\/periods\/20\d\d-20\d\d\/months\/\d{4}-\d{2}$/,
    )
  })

  it('shows the loader, then the not-found state', async () => {
    getPeriodFile.mockReturnValue(new Promise(() => {}))
    const loading = mount(SettlementView, {
      props: { periodId: nextPeriodId() },
      global: { plugins: [router] },
    })
    expect(loading.find('[data-testid="period-loading"]').exists()).toBe(true)
    const { NotFoundError } = await import('@/sync/periodsApi')
    getPeriodFile.mockRejectedValue(new NotFoundError())
    const missing = mount(SettlementView, {
      props: { periodId: nextPeriodId() },
      global: { plugins: [router] },
    })
    await flushPromises()
    expect(missing.get('[data-testid="not-found-message"]').text()).toMatch(/est introuvable\.$/)
    expect(missing.get('[data-testid="not-found-back"]').attributes('href')).toBe('/')
  })

  it('shows the read-only notice for a file that broke a rule', async () => {
    const { wrapper } = await openSettlement((json) => (json.schemaVersion = 1))
    expect(wrapper.find('[data-testid="period-read-only"]').exists()).toBe(true)
  })
})
