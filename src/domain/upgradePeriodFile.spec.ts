import { describe, expect, it } from 'vitest'

import { everyEstimatedKey, HEAT_PUMP_KEY } from './estimatedKeys'
import { monthEntry } from './monthEntry.testHelper'
import type { PeriodFile } from './periodFile'
import { upgradeFromV2ToV3, upgradeStatus } from './upgradePeriodFile'

const fileOf = (...months: PeriodFile['months']): PeriodFile => ({
  schemaVersion: 2,
  periodName: '2026-2027',
  monthlyTenantBillAdvance: 70,
  months,
})

describe('upgradeFromV2ToV3', () => {
  it('sets only schemaVersion on a month that is not estimated', () => {
    const month = monthEntry()
    const file = fileOf(month)

    upgradeFromV2ToV3(file)

    expect(file.schemaVersion).toBe(3)
    expect(file.months[0]).toEqual(monthEntry())
  })

  it('keeps the indexes still equal to the copy, plus the heat pump amount', () => {
    const month = monthEntry({
      common: { tenantBillAdvance: 0, estimated: true },
      waterConsumption: { mainMeter: 100, studioSoftenedMeter: 55 },
    })
    const file = fileOf(month)

    upgradeFromV2ToV3(file, {
      [month.month]: {
        'waterConsumption.mainMeter': 100,
        'waterConsumption.studioSoftenedMeter': 50,
      },
    })

    expect(file.months[0].common.estimatedKeys).toEqual([
      'waterConsumption.mainMeter',
      HEAT_PUMP_KEY,
    ])
    expect(file.months[0].common).not.toHaveProperty('estimated')
  })

  it('lists every estimated value when there is no copy', () => {
    const month = monthEntry({ common: { tenantBillAdvance: 0, estimated: true } })
    const file = fileOf(month)

    upgradeFromV2ToV3(file, {})

    expect(file.months[0].common.estimatedKeys).toEqual(everyEstimatedKey(month))
    expect(file.months[0].common).not.toHaveProperty('estimated')
  })
})

describe('upgradeStatus', () => {
  it('offers an open v2 file whose only problem is its version', () => {
    expect(upgradeStatus({ schemaVersion: 2 }, [{ code: 'schema-version' }])).toBe('upgrade')
  })
  it('blocks an open v2 file with another problem', () => {
    expect(
      upgradeStatus({ schemaVersion: 2 }, [{ code: 'schema-version' }, { code: 'months' }]),
    ).toBe('blocked')
  })
  it('ignores a closed, a v3 or a valid file', () => {
    expect(upgradeStatus({ schemaVersion: 2, closedOn: '2027-09-01' }, [])).toBeUndefined()
    expect(upgradeStatus({ schemaVersion: 3 }, [])).toBeUndefined()
    expect(upgradeStatus({ schemaVersion: 2 }, [{ code: 'months' }])).toBeUndefined()
  })
})
