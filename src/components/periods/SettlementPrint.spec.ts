import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { computePeriodFigures } from '@/domain/periodFigures'
import { completeMonth, validPeriodJson } from '@tests/helpers/periodFile'
import SettlementPrint from './SettlementPrint.vue'
import { formatValue } from './periodLines'

const getPeriodFile = vi.hoisted(() => vi.fn())
const putPeriodFile = vi.hoisted(() => vi.fn())
const enqueuePatch = vi.hoisted(() => vi.fn())
vi.mock('@/sync/dataLocationCheck', () => ({ throwWhenDataLocationIsWrong: async () => {} }))
vi.mock('@/sync/periodsApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/sync/periodsApi')>()),
  getPeriodFile,
  putPeriodFile,
}))
vi.mock('@/sync/patchQueue', () => ({ enqueuePatch: enqueuePatch, listPatches: async () => [] }))
vi.mock('@/sync/periodCopies', () => ({
  savePeriodCopy: async () => {},
  readPeriodCopy: async () => undefined,
}))
vi.mock('@/sync/drainQueue', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/sync/drainQueue')>()),
  drainQueue: async () => new Map(),
}))

const loadMeterPhotos = vi.hoisted(() => vi.fn())
const saveMeterPhoto = vi.hoisted(() => vi.fn())
vi.mock('@/sync/meterPhotos', () => ({ loadMeterPhotos, saveMeterPhoto }))

// The period state is shared by the module, so every test opens its own period.
let nextYear = 2040
const nextPeriodId = () => `${nextYear}-${++nextYear}`

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { template: '<i />' } }],
})

const euros = (value: number) => formatValue('money', value)

type Json = ReturnType<typeof validPeriodJson> & Record<string, unknown>

// A period of twelve complete months, 5 € of heat pump maintenance a month.
async function openPrint(edit: (json: Json) => void = () => {}, complete = true) {
  const periodId = nextPeriodId()
  const json = validPeriodJson(periodId) as Json
  if (complete) {
    json.months = json.months.map(({ month }) => {
      const entry = completeMonth(month)
      entry.heatPumpMaintenance.billedAmount = 5
      return entry
    }) as never
  }
  json.tenantName = 'SMITH Jane'
  json.landlordName = 'DUPONT Jean et Marie'
  edit(json)
  getPeriodFile.mockResolvedValue({ json, sha: 's' })
  const wrapper = mount(SettlementPrint, { props: { periodId }, global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, periodId, totals: computePeriodFigures(json as never).totals }
}

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.resetModules()
  getPeriodFile.mockReset()
  putPeriodFile.mockReset()
  enqueuePatch.mockReset()
  loadMeterPhotos.mockReset().mockResolvedValue({})
  saveMeterPhoto.mockReset()
  document.title = 'Suivi des charges'
})

describe('Bilan de consommation et charges', () => {
  it('titles the letter with the period and the settlement state', async () => {
    const { wrapper, periodId } = await openPrint()
    expect(wrapper.get('[data-testid="letter-title"]').text()).toBe(
      `Bilan de consommation et charges ${periodId} (provisoire)`,
    )
  })

  it('shows a date-span name as a label, with a document title usable as a file name', async () => {
    const { wrapper } = await openPrint((json) => (json.periodName = '2026-09-14_2027-09-12'))
    expect(wrapper.get('[data-testid="letter-title"]').text()).toContain(
      'Bilan de consommation et charges 14/09/2026 - 12/09/2027',
    )
    expect(document.title).toBe('Bilan de consommation et charges - 14-09-2026 - 12-09-2027')
  })

  it('says Régularisation estimée, then the closing date once closed', async () => {
    const estimated = await openPrint((json) => {
      ;(json.months[11].common as { estimatedKeys?: string[] }).estimatedKeys = [
        'waterConsumption.mainMeter',
      ]
    })
    expect(estimated.wrapper.get('[data-testid="letter-title"]').text()).toContain(
      '(Régularisation estimée)',
    )
    const closed = await openPrint((json) => (json.closedOn = '2041-09-05'))
    expect(closed.wrapper.get('[data-testid="letter-title"]').text()).toContain(
      '(définitive, clôturée le 05/09/2041)',
    )
  })

  it('watermarks PROVISOIRE on a provisional settlement, ESTIMÉ on an estimated one, nothing once closed', async () => {
    const provisional = await openPrint()
    expect(provisional.wrapper.get('[data-testid="watermark"]').text()).toBe('PROVISOIRE')
    const estimated = await openPrint((json) => {
      ;(json.months[11].common as { estimatedKeys?: string[] }).estimatedKeys = [
        'waterConsumption.mainMeter',
      ]
    })
    expect(estimated.wrapper.get('[data-testid="watermark"]').text()).toBe('ESTIMÉ')
    const closed = await openPrint((json) => (json.closedOn = '2041-09-05'))
    expect(closed.wrapper.find('[data-testid="watermark"]').exists()).toBe(false)
  })

  it('shows the period dates and the tenant name', async () => {
    const { wrapper } = await openPrint((json) => {
      ;(json.months[0].common as { startDate?: string }).startDate = '2025-09-14'
      ;(json.months[11].common as { endDate?: string }).endDate = '2026-09-12'
    })
    expect(wrapper.get('[data-testid="letter-dates"]').text()).toBe(
      'Du : 14/09/2025 Au : 12/09/2026',
    )
    expect(wrapper.get('[data-testid="letter-tenant"]').text()).toBe('Locataire : SMITH Jane')
  })

  it('shows one line per section with the tenant share, and no monthly detail', async () => {
    const { wrapper } = await openPrint()
    const heatPump = wrapper.get('[data-testid="settlement-heatPumpMaintenance"]')
    expect(heatPump.text()).toContain('Entretien')
    expect(heatPump.get('[data-testid="section-total"]').text()).toBe(euros(60))
    expect(heatPump.findAll('td')).toHaveLength(1)
  })

  it('shows the total of shares, the advances, the balance with its direction and the next advance', async () => {
    const { wrapper, totals } = await openPrint()
    expect(wrapper.get('[data-testid="total-tenant-shares"]').text()).toBe(
      euros(totals.totalTenantShares!),
    )
    expect(wrapper.get('[data-testid="advances-received"]').text()).toBe(
      euros(totals.advancesReceived!),
    )
    expect(wrapper.get('[data-testid="balance"]').text()).toBe(euros(totals.balance!))
    expect(wrapper.get('[data-testid="settlement-direction"]').text()).toBe(
      `Le locataire doit au bailleur ${euros(-totals.balance!)}`,
    )
    const next = wrapper.get('[data-testid="next-advance"]').text()
    expect(next).toContain(euros(totals.nextAdvance!))
    expect(next).toContain(`moyenne exacte : ${euros(totals.averageAdvance!)}`)
  })

  it('says a figure is provisional in words, not with the warning icon', async () => {
    const { wrapper } = await openPrint(undefined, false)
    expect(wrapper.get('[data-testid="letter-provisional"]').text()).toBe(
      'Valeur provisoire, car les saisies du mois sont incomplètes.',
    )
    expect(wrapper.find('[data-testid="provisional-warning"]').exists()).toBe(false)
  })

  it('has no provisional sentence when every month is complete', async () => {
    const { wrapper } = await openPrint()
    expect(wrapper.find('[data-testid="letter-provisional"]').exists()).toBe(false)
  })

  it('has a signature block with both names and a blank date and place line', async () => {
    const { wrapper } = await openPrint()
    expect(wrapper.get('[data-testid="signature-landlord"]').text()).toBe(
      'Le bailleur : DUPONT Jean et Marie',
    )
    expect(wrapper.get('[data-testid="signature-tenant"]').text()).toBe('Le locataire : SMITH Jane')
    expect(wrapper.get('[data-testid="letter-place"]').text()).toMatch(/^Le \.+, à \.+$/)
  })

  it('warns on screen only, with a link to the settings, when the landlord name is missing', async () => {
    const missing = await openPrint((json) => delete json.landlordName)
    const warning = missing.wrapper.get('[data-testid="landlord-missing"]')
    expect(warning.classes()).toContain('print:hidden')
    expect(warning.get('a').attributes('href')).toBe(`/periods/${missing.periodId}`)
    const present = await openPrint()
    expect(present.wrapper.find('[data-testid="landlord-missing"]').exists()).toBe(false)
  })

  it('hides the Du / Au line and warns on screen only when a date is missing', async () => {
    const { wrapper } = await openPrint((json) => {
      delete (json.months[0].common as { startDate?: string }).startDate
    })
    expect(wrapper.find('[data-testid="letter-dates"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="dates-missing"]').classes()).toContain('print:hidden')
    expect(wrapper.text()).not.toContain('…')
  })

  it('refuses a signature file that is not an image, with an on-screen error', async () => {
    const { wrapper } = await openPrint()
    const input = wrapper.get('[data-testid="signature-input"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'sign.pdf', { type: 'application/pdf' })],
    })
    await input.trigger('change')
    expect(wrapper.get('[data-testid="signature-error"]').classes()).toContain('print:hidden')
    expect(wrapper.find('[data-testid="signature-image"]').exists()).toBe(false)
  })

  it('keeps the last picked signature when an earlier read ends later', async () => {
    const { wrapper } = await openPrint()
    const input = wrapper.get('[data-testid="signature-input"]')
    const pick = async (type: string) => {
      Object.defineProperty(input.element, 'files', {
        value: [new File(['x'], 'a', { type })],
        configurable: true,
      })
      await input.trigger('change')
    }
    await pick('image/png')
    await pick('image/jpeg')
    await vi.waitFor(() =>
      expect(wrapper.get('[data-testid="signature-image"]').attributes('src')).toMatch(
        /^data:image\/jpeg/,
      ),
    )
  })

  it('ignores a late load from the aborted reader: the newer pick wins', async () => {
    const readers: { onload?: () => void; result?: string }[] = []
    class FakeReader {
      onload?: () => void
      onerror?: () => void
      result?: string
      abort = vi.fn()
      readAsDataURL = vi.fn()
      constructor() {
        readers.push(this)
      }
    }
    vi.stubGlobal('FileReader', FakeReader)
    const { wrapper } = await openPrint()
    const input = wrapper.get('[data-testid="signature-input"]')
    for (const type of ['image/png', 'image/jpeg']) {
      Object.defineProperty(input.element, 'files', {
        value: [new File(['x'], 'a', { type })],
        configurable: true,
      })
      await input.trigger('change')
    }
    readers[1].result = 'data:image/jpeg;base64,NEW'
    readers[1].onload?.()
    readers[0].result = 'data:image/png;base64,OLD'
    readers[0].onload?.() // the aborted reader's event still arrives
    await flushPromises()
    expect(wrapper.get('[data-testid="signature-image"]').attributes('src')).toBe(
      'data:image/jpeg;base64,NEW',
    )
    vi.unstubAllGlobals()
  })

  it('prints on the Print button', async () => {
    const print = vi.fn()
    vi.stubGlobal('print', print)
    const { wrapper } = await openPrint()
    await wrapper.get('[data-testid="print-button"]').trigger('click')
    expect(print).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
  })

  it('has a back link to the settlement page', async () => {
    const { wrapper, periodId } = await openPrint()
    expect(wrapper.get('[data-testid="print-back"]').attributes('href')).toBe(
      `/periods/${periodId}/settlement`,
    )
  })

  it('shows the read-only notice on screen only', async () => {
    const { wrapper } = await openPrint((json) => (json.schemaVersion = 1))
    const notice = wrapper.get('[data-testid="period-read-only"]')
    expect(notice.classes()).toContain('print:hidden')
  })

  it('hides the screen controls when printing', async () => {
    const { wrapper } = await openPrint()
    expect(wrapper.get('[data-testid="print-controls"]').classes()).toContain('print:hidden')
  })

  it('sets the document title and restores it on leaving', async () => {
    const { wrapper, periodId } = await openPrint()
    expect(document.title).toBe(`Bilan de consommation et charges - ${periodId}`)
    wrapper.unmount()
    expect(document.title).toBe('Suivi des charges')
  })

  it('shows the loader, then the not-found state, then the retry', async () => {
    getPeriodFile.mockReturnValue(new Promise(() => {}))
    const loading = mount(SettlementPrint, {
      props: { periodId: nextPeriodId() },
      global: { plugins: [router] },
    })
    expect(loading.find('[data-testid="period-loading"]').exists()).toBe(true)
    const { NotFoundError } = await import('@/sync/periodsApi')
    getPeriodFile.mockRejectedValue(new NotFoundError())
    const missing = mount(SettlementPrint, {
      props: { periodId: nextPeriodId() },
      global: { plugins: [router] },
    })
    await flushPromises()
    expect(missing.get('[data-testid="not-found-message"]').text()).toMatch(/est introuvable\.$/)
    getPeriodFile.mockRejectedValue(new Error('network'))
    const failed = mount(SettlementPrint, {
      props: { periodId: nextPeriodId() },
      global: { plugins: [router] },
    })
    await flushPromises()
    expect(failed.find('[data-testid="period-retry"]').exists()).toBe(true)
  })

  it('shows the payment method and the uploaded signature in the letter, and hides the inputs when printing', async () => {
    const { wrapper } = await openPrint()
    expect(wrapper.find('[data-testid="letter-payment"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="signature-image"]').exists()).toBe(false)
    await wrapper.get('[data-testid="payment-method-input"]').setValue('en liquide')
    expect(wrapper.get('[data-testid="letter-payment"]').text()).toBe('Payé : en liquide')
    const input = wrapper.get('[data-testid="signature-input"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'sign.png', { type: 'image/png' })],
    })
    await input.trigger('change')
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="signature-image"]').exists()).toBe(true),
    )
    expect(wrapper.get('[data-testid="signature-landlord"] img').attributes('src')).toMatch(
      /^data:image\/png/,
    )
    expect(wrapper.get('[data-testid="print-inputs"]').classes()).toContain('print:hidden')
  })

  it('sends the payment method and the signature nowhere: no queued patch, no save to the data repository', async () => {
    const { wrapper } = await openPrint()
    await wrapper.get('[data-testid="payment-method-input"]').setValue('virement')
    const input = wrapper.get('[data-testid="signature-input"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'sign.png', { type: 'image/png' })],
    })
    await input.trigger('change')
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="signature-image"]').exists()).toBe(true),
    )
    await flushPromises()
    expect(enqueuePatch).not.toHaveBeenCalled()
    expect(putPeriodFile).not.toHaveBeenCalled()
  })

  it('asks again after leaving the route, and persists nothing', async () => {
    const { wrapper, periodId } = await openPrint()
    await wrapper.get('[data-testid="payment-method-input"]').setValue('en liquide')
    expect(localStorage.length + sessionStorage.length).toBe(0)
    wrapper.unmount()
    const again = mount(SettlementPrint, { props: { periodId }, global: { plugins: [router] } })
    await flushPromises()
    expect(
      (again.get('[data-testid="payment-method-input"]').element as HTMLInputElement).value,
    ).toBe('')
    expect(again.find('[data-testid="letter-payment"]').exists()).toBe(false)
  })
})

describe('Photos des compteurs', () => {
  const blob = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' })
  const pick = async (wrapper: Awaited<ReturnType<typeof openPrint>>['wrapper'], meter: string) => {
    const input = wrapper.get(`[data-testid="photo-input-${meter}"]`)
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'photo.png', { type: 'image/png' })],
      configurable: true,
    })
    await input.trigger('change')
    await flushPromises()
  }

  it('prints no page 2 without a picture', async () => {
    const { wrapper } = await openPrint()
    expect(wrapper.find('[data-testid="letter-photos"]').exists()).toBe(false)
  })

  it('shows an uploaded picture on page 2 with its label', async () => {
    saveMeterPhoto.mockResolvedValue(blob())
    const { wrapper, periodId } = await openPrint()

    await pick(wrapper, 'softened-water')

    expect(saveMeterPhoto).toHaveBeenCalledWith(periodId, 'softened-water', expect.any(File))
    const section = wrapper.get('[data-testid="letter-photos"]')
    expect(section.classes()).toContain('break-before-page')
    expect(section.get('[data-testid="photo-softened-water"]').text()).toBe('Eau adoucie')
    expect(section.findAll('img')).toHaveLength(1)
  })

  it('shows the pictures already uploaded, in meter order', async () => {
    loadMeterPhotos.mockResolvedValue({ 'non-softened-water': blob(), electricity: blob() })
    const { wrapper } = await openPrint()

    expect(
      wrapper.findAll('[data-testid="letter-photos"] figcaption').map((c) => c.text()),
    ).toEqual(['Électricité', 'Eau non adoucie'])
  })

  it('accepts a picture for a closed period, whose file stays untouched', async () => {
    saveMeterPhoto.mockResolvedValue(blob())
    const { wrapper } = await openPrint((json) => (json.closedOn = '2041-09-05'))

    await pick(wrapper, 'electricity')

    expect(wrapper.find('[data-testid="photo-electricity"]').exists()).toBe(true)
    expect(putPeriodFile).not.toHaveBeenCalled()
    expect(enqueuePatch).not.toHaveBeenCalled()
  })

  it('says so when the upload fails', async () => {
    saveMeterPhoto.mockRejectedValue(new Error('boom'))
    const { wrapper } = await openPrint()

    await pick(wrapper, 'electricity')

    expect(wrapper.get('[data-testid="photo-error"]').text()).toContain('Électricité')
    expect(wrapper.find('[data-testid="letter-photos"]').exists()).toBe(false)
  })

  it('disables the inputs with a message offline, and keeps printing the pictures', async () => {
    loadMeterPhotos.mockResolvedValue({ electricity: blob() })
    const { wrapper } = await openPrint()
    window.dispatchEvent(new Event('offline'))
    await flushPromises()
    try {
      expect(wrapper.find('[data-testid="photos-offline"]').exists()).toBe(true)
      for (const meter of ['electricity', 'softened-water', 'non-softened-water']) {
        expect(wrapper.get(`[data-testid="photo-input-${meter}"]`).attributes('disabled')).toBe('')
      }
      expect(wrapper.find('[data-testid="photo-electricity"]').exists()).toBe(true)
    } finally {
      window.dispatchEvent(new Event('online'))
    }
  })
})
