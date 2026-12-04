import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import PeriodListItem from './PeriodListItem.vue'

interface Mocked {
  status: string
  file?: unknown
  figures?: unknown
  warnings: string[]
}
const own = vi.hoisted<Mocked>(() => ({ status: 'ready', warnings: [] }))
const previous = vi.hoisted<{ status: string; file?: unknown }>(() => ({ status: 'ready' }))
vi.mock('@/composables/usePeriods', async () => {
  const { computed } = await import('vue')
  let calls = 0
  return {
    // The tile calls usePeriod twice per mount: its own period, then the previous one.
    usePeriod: () =>
      calls++ % 2 === 0
        ? {
            status: computed(() => own.status),
            file: computed(() => own.file),
            figures: computed(() => own.figures),
            warnings: computed(() => own.warnings),
          }
        : { status: computed(() => previous.status), file: computed(() => previous.file) },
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

function tile(
  state: Partial<Mocked>,
  props: { previousId?: string; nextId?: string } = {},
  previousFile?: unknown,
  previousStatus = 'ready',
) {
  Object.assign(own, { status: 'ready', file: undefined, figures: undefined, warnings: [] }, state)
  previous.file = previousFile
  previous.status = previousStatus
  return mount(PeriodListItem, {
    props: { id: '2026-2027', ...props },
    global: { plugins: [router] },
  })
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

  it('shows a draft while the previous period is open, and "En cours" otherwise', () => {
    const file = { months: [{}] }
    const figures = { months: [], totals }
    expect(badge(tile({ file, figures }, { previousId: '2025-2026' }, { months: [] }))).toBe(
      'Brouillon',
    )
    expect(badge(tile({ file, figures }, { previousId: '2025-2026' }, { closedOn: 'x' }))).toBe(
      'En cours',
    )
    expect(badge(tile({ file, figures }))).toBe('En cours')
  })

  it('shows "En clôture" with twelve months and a next period', () => {
    const file = { months: Array.from({ length: 12 }, () => ({})) }
    expect(badge(tile({ file, figures: { months: [], totals } }, { nextId: '2027-2028' }))).toBe(
      'En clôture',
    )
  })

  it('shows "n / 12 mois", the section totals with "-" when uncomputable, and the balance as provisional', () => {
    const w = tile({ file: { months: [{}, {}, {}] }, figures: { months: [], totals } })
    expect(w.get('[data-testid="period-months"]').text()).toBe('3 / 12 mois')
    expect(w.get('[data-testid="period-total-electricity"]').text()).toBe('212,75 €')
    expect(w.get('[data-testid="period-total-heatPumpMaintenance"]').text()).toBe('—')
    expect(w.get('[data-testid="period-balance"]').text()).toContain('(provisoire)')
  })

  it('shows the provisional warning on the balance, opening on focus and on click', async () => {
    const w = tile({
      file: { months: [{}] },
      figures: { months: [], totals: { ...totals, provisional: true } },
    })
    const icon = w.get('[data-testid="provisional-warning"]')
    expect(w.find('[data-testid="provisional-tooltip"]').exists()).toBe(false)
    await icon.trigger('focus')
    expect(w.get('[data-testid="provisional-tooltip"]').text()).toBe(
      'Valeur provisoire, car les saisies du mois sont incomplètes.',
    )
    await icon.trigger('blur')
    await icon.trigger('click')
    expect(w.find('[data-testid="provisional-tooltip"]').exists()).toBe(true)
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
      warnings: ['invalid-tariff-mode'],
    })
    expect(w.get('[data-testid="period-warnings"]').text()).toBe('3 avertissements')
    expect(
      tile({ file, figures: { months: [{ warnings: {} }], totals } })
        .find('[data-testid="period-warnings"]')
        .exists(),
    ).toBe(false)
  })

  it('shows "…" instead of a status while the previous period loads', () => {
    const file = { months: [{}] }
    const w = tile(
      { file, figures: { months: [], totals } },
      { previousId: '2025-2026' },
      undefined,
      'loading',
    )
    expect(badge(w)).toBe('…')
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
