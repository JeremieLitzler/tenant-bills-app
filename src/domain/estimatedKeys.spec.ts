import { describe, expect, it } from 'vitest'

import { estimatedKeysOf, inactiveTariffKeys, isEstimatedMonth } from './estimatedKeys'
import { monthEntry as month } from './monthEntry.testHelper'

describe('isEstimatedMonth', () => {
  it('is true for a non-empty estimatedKeys', () => {
    expect(
      isEstimatedMonth(month({ common: { tenantBillAdvance: 0, estimatedKeys: ['a.b'] } })),
    ).toBe(true)
  })
  it('is false for an empty or missing estimatedKeys', () => {
    expect(isEstimatedMonth(month({ common: { tenantBillAdvance: 0, estimatedKeys: [] } }))).toBe(
      false,
    )
    expect(isEstimatedMonth(month())).toBe(false)
  })
  it('is true for a schema v2 estimated: true, and an empty estimatedKeys wins over it', () => {
    expect(isEstimatedMonth(month({ common: { tenantBillAdvance: 0, estimated: true } }))).toBe(
      true,
    )
    expect(
      isEstimatedMonth(
        month({ common: { tenantBillAdvance: 0, estimated: true, estimatedKeys: [] } }),
      ),
    ).toBe(false)
  })
})

describe('estimatedKeysOf', () => {
  it('reads a schema v2 estimated: true as every value the initialization estimates', () => {
    const keys = estimatedKeysOf(
      month({
        common: { tenantBillAdvance: 0, estimated: true },
        electricity: { tariffMode: 'hchp' },
      }),
    )
    expect(keys).toContain('electricity.studioHp')
    expect(keys).not.toContain('electricity.mainBase')
    expect(keys).toContain('heatPumpMaintenance.billedAmount')
  })
})

describe('inactiveTariffKeys', () => {
  it('lists the estimated registers of the tariff the mode no longer reads', () => {
    const base = month({
      common: {
        tenantBillAdvance: 0,
        estimatedKeys: ['electricity.mainHc', 'electricity.mainBase', 'waterConsumption.mainMeter'],
      },
      electricity: { tariffMode: 'base' },
    })
    expect(inactiveTariffKeys(base)).toEqual(['electricity.mainHc'])
  })
})
