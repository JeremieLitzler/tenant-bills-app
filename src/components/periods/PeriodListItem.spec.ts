import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import PeriodListItem from './PeriodListItem.vue'

interface Mocked {
  status: string
  file?: unknown
  figures?: unknown
  warnings: { code: string; months: string[] }[]
}
const own = vi.hoisted<Mocked>(() => ({ status: 'ready', warnings: [] }))
const usePeriodSpy = vi.hoisted(() => vi.fn())
vi.mock('@/composables/usePeriods', async () => {
  const { computed } = await import('vue')
  return {
    usePeriod: () => {
      usePeriodSpy()
      return {
        status: computed(() => own.status),
        file: computed(() => own.file),
        figures: computed(() => own.figures),
        warnings: computed(() => own.warnings),
      }
    },
  }
})

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { template: '<i />' } }],
})

const totals = {
  waterConsumptionTenant: 96.4,
  waterTreatmentTenant: 148.2,
  electricityTenant: 212.75,
  waterSoftenerTenant: 31.9,
  internetTenant: 84,
  heatPumpMaintenanceTenant: undefined,
  advancesReceived: 700,
  settlementAmount: 12.5,
  settlementDirection: 'landlordToTenant',
}

function tile(state: Partial<Mocked>) {
  Object.assign(own, { status: 'ready', file: undefined, figures: undefined, warnings: [] }, state)
  return mount(PeriodListItem, { props: { id: '2026-2027' }, global: { plugins: [router] } })
}

const badge = (w: ReturnType<typeof tile>) => w.get('[data-testid="period-status"]').text()

describe('PeriodListItem', () => {
  it('shows a closed period as "Clôturée" with a final balance', () => {
    const w = tile({
      file: { closedOn: '2026-09-12', months: [{}] },
      figures: { months: [], totals },
    })
    expect(badge(w)).toBe('Clôturée')
    expect(w.get('[data-testid="period-balance"]').text()).toBe(
      'Le bailleur doit au locataire 12,50 € (final)',
    )
  })

  it('shows "Brouillon" with one month, "En cours" with two and "En clôture" with twelve', () => {
    const figures = { months: [], totals }
    const months = (n: number) => ({ months: Array.from({ length: n }, () => ({})) })
    expect(badge(tile({ file: months(1), figures }))).toBe('Brouillon')
    expect(badge(tile({ file: months(2), figures }))).toBe('En cours')
    expect(badge(tile({ file: months(12), figures }))).toBe('En clôture')
  })

  it('loads only its own period', () => {
    usePeriodSpy.mockClear()
    tile({ file: { months: [{}] }, figures: { months: [], totals } })
    expect(usePeriodSpy).toHaveBeenCalledTimes(1)
  })

  it('shows "n / 12 mois", the section totals with "-" when uncomputable, and the balance as provisional', () => {
    const w = tile({ file: { months: [{}, {}, {}] }, figures: { months: [], totals } })
    expect(w.get('[data-testid="period-months"]').text()).toBe('3 / 12 mois')
    expect(w.get('[data-testid="period-total-electricity"]').text()).toBe('212,75 €')
    expect(w.get('[data-testid="period-total-heatPumpMaintenance"]').text()).toBe('—')
    expect(w.get('[data-testid="period-balance"]').text()).toContain('(provisoire)')
  })

  it('shows the provisional message under the balance on focus, hover and click', async () => {
    const w = tile({
      file: { months: [{}] },
      figures: { months: [], totals: { ...totals, provisional: true } },
    })
    const icon = w.get('[data-testid="provisional-warning"]')
    const message = () => w.find('[data-testid="provisional-message"]')
    expect(message().exists()).toBe(false)
    await icon.trigger('focus')
    expect(message().text()).toBe('Valeur provisoire, car les saisies du mois sont incomplètes.')
    await icon.trigger('blur')
    expect(message().exists()).toBe(false)
    await icon.trigger('pointerenter', { pointerType: 'mouse' })
    expect(message().exists()).toBe(true)
    await icon.trigger('pointerleave', { pointerType: 'mouse' })
    expect(message().exists()).toBe(false)
    await icon.trigger('click')
    expect(message().exists()).toBe(true)
  })

  it('keeps the message open on the click after a hover or focus, closes on a second click, Escape and a click outside', async () => {
    const w = mount(PeriodListItem, {
      props: { id: '2026-2027' },
      global: { plugins: [router] },
      attachTo: document.body,
    })
    Object.assign(own, {
      status: 'ready',
      file: { months: [{}] },
      figures: { months: [], totals: { ...totals, provisional: true } },
      warnings: [],
    })
    await w.vm.$forceUpdate()
    const icon = w.get('[data-testid="provisional-warning"]')
    const message = () => w.find('[data-testid="provisional-message"]')
    await icon.trigger('pointerenter', { pointerType: 'touch' })
    expect(message().exists()).toBe(false) // a tap fires its own click
    await icon.trigger('pointerenter', { pointerType: 'mouse' })
    await icon.trigger('click')
    expect(message().exists()).toBe(true)
    await icon.trigger('pointerleave', { pointerType: 'mouse' })
    await icon.trigger('click')
    await icon.trigger('click')
    expect(message().exists()).toBe(false)
    await icon.trigger('click')
    await icon.trigger('keydown', { key: 'Escape' })
    expect(message().exists()).toBe(false)
    await icon.trigger('click')
    document.body.click()
    await w.vm.$nextTick()
    expect(message().exists()).toBe(false)
    w.unmount()
  })

  it('keeps the warning button outside the link and clicking it shows the message without navigating', async () => {
    const w = tile({
      file: { months: [{}] },
      figures: { months: [], totals: { ...totals, provisional: true } },
    })
    const icon = w.get('[data-testid="provisional-warning"]')
    expect(icon.element.tagName).toBe('BUTTON')
    expect(w.get('a').find('[data-testid="provisional-warning"]').exists()).toBe(false)
    await icon.trigger('click')
    expect(w.find('[data-testid="provisional-message"]').exists()).toBe(true)
  })

  it('shows no warning on a complete balance', () => {
    const w = tile({
      file: { months: [{}] },
      figures: { months: [], totals: { ...totals, provisional: false } },
    })
    expect(w.find('[data-testid="provisional-warning"]').exists()).toBe(false)
  })

  it('shows "Solde : —" when the balance cannot be computed', () => {
    const w = tile({
      file: { months: [{}] },
      figures: { months: [], totals: { ...totals, settlementAmount: undefined } },
    })
    expect(w.get('[data-testid="period-balance"]').text()).toContain('Solde : —')
  })

  it('counts month and period-file warnings together, and hides the count at 0', () => {
    const file = { months: [{}] }
    const w = tile({
      file,
      figures: { months: [{ warnings: { a: 'x', b: 'y' } }, { warnings: {} }], totals },
      warnings: [{ code: 'invalid-tariff-mode', months: ['2027-01'] }],
    })
    expect(w.get('[data-testid="period-warnings"]').text()).toBe('3 avertissements')
    expect(
      tile({ file, figures: { months: [{ warnings: {} }], totals } })
        .find('[data-testid="period-warnings"]')
        .exists(),
    ).toBe(false)
  })

  it('fills one bar segment per month', () => {
    const w = tile({ file: { months: [{}, {}, {}] }, figures: { months: [], totals } })
    expect(w.findAll('i.bg-theme-brand')).toHaveLength(3)
    expect(w.findAll('i')).toHaveLength(12)
  })

  it('shows "…" while the period loads', () => {
    expect(badge(tile({ status: 'loading' }))).toBe('…')
  })

  it('shows a warning "Aucun statut" and no summary when the period failed to load', () => {
    const w = tile({ status: 'error' })
    expect(badge(w)).toBe('Aucun statut')
    expect(w.find('[data-testid="period-status"] svg').exists()).toBe(true)
    expect(w.find('[data-testid="period-balance"]').exists()).toBe(false)
    expect(w.get('a').attributes('href')).toBe('/periods/2026-2027')
  })
})

describe('PeriodListItem title', () => {
  it('shows a date-span id as a readable label, linked by its id', () => {
    const w = mount(PeriodListItem, {
      props: { id: '2026-09-14_2027-09-12' },
      global: { plugins: [router] },
    })
    const link = w.get('h2 a')
    expect(link.text()).toBe('14/09/2026 - 12/09/2027')
    expect(link.attributes('href')).toBe('/periods/2026-09-14_2027-09-12')
  })
})
