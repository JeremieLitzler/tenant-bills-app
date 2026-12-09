import { describe, expect, it } from 'vitest'

import {
  canClose,
  closeChecks,
  canCreateNewPeriod,
  monthsWithoutAdvance,
  periodStatus,
  settlementState,
} from './periodState'
import type { PeriodFile } from './periodFile'
import { completeMonth, validPeriodJson } from '@tests/helpers/periodFile'

const period = (months = 12, over: Partial<PeriodFile> = {}): PeriodFile => {
  const json = validPeriodJson()
  return {
    ...json,
    months: json.months.slice(0, months).map((m) => completeMonth(m.month)),
    ...over,
  } as PeriodFile
}

describe('periodStatus', () => {
  it('is closed when closedOn is present, whatever the month count', () => {
    expect(periodStatus(period(12, { closedOn: '2027-10-11' }))).toBe('closed')
    expect(periodStatus(period(1, { closedOn: '2027-10-11' }))).toBe('closed')
  })
  it('is draft with one month', () => {
    expect(periodStatus(period(1))).toBe('draft')
  })
  it('is ongoing with two to eleven months', () => {
    expect(periodStatus(period(2))).toBe('ongoing')
    expect(periodStatus(period(11))).toBe('ongoing')
  })
  it('is ending with twelve months', () => {
    expect(periodStatus(period(12))).toBe('ending')
  })
})

describe('canClose', () => {
  it('is allowed with twelve complete, non-estimated months', () => {
    expect(canClose(period())).toBe(true)
  })
  it('is refused with fewer than twelve months', () => {
    expect(canClose(period(11))).toBe(false)
  })
  it('is refused with an incomplete month (missing reading date)', () => {
    const file = period()
    delete file.months[3].common.endDate
    expect(canClose(file)).toBe(false)
  })
  it('is refused while the twelfth month is estimated', () => {
    const file = period()
    file.months[11].common.estimatedKeys = ['waterConsumption.mainMeter']
    expect(canClose(file)).toBe(false)
  })
  it('is refused while an earlier month is estimated', () => {
    const file = period()
    file.months[4].common.estimatedKeys = ['waterConsumption.mainMeter']
    expect(canClose(file)).toBe(false)
  })
  it('is refused with more than twelve months', () => {
    const file = period()
    file.months.push(completeMonth('2027-09'))
    expect(canClose(file)).toBe(false)
  })
  it('is refused once closed', () => {
    expect(canClose(period(12, { closedOn: '2027-10-11' }))).toBe(false)
  })
})

describe('closeChecks', () => {
  it('flags each condition separately', () => {
    const file = period(11, { closedOn: '2027-10-11' })
    delete file.months[3].common.endDate
    file.months[4].common.estimatedKeys = ['waterConsumption.mainMeter']
    expect(closeChecks(file)).toEqual({
      notClosed: false,
      twelveMonths: false,
      allComplete: false,
      noneEstimated: false,
    })
    expect(Object.values(closeChecks(period())).every(Boolean)).toBe(true)
  })
})

describe('monthsWithoutAdvance', () => {
  it('lists the months whose advance is 0', () => {
    const file = period(3)
    file.months[1].common.tenantBillAdvance = 70
    expect(monthsWithoutAdvance(file)).toEqual([file.months[0].month, file.months[2].month])
  })
})

describe('monthsWithoutAdvance when every advance is typed', () => {
  it('returns an empty list', () => {
    const file = period(2)
    file.months.forEach((m) => (m.common.tenantBillAdvance = 70))
    expect(monthsWithoutAdvance(file)).toEqual([])
  })
})

describe('canCreateNewPeriod', () => {
  it('is allowed with no previous file', () => {
    expect(canCreateNewPeriod(undefined)).toBe(true)
  })
  it('is refused while the previous twelfth month does not exist', () => {
    expect(canCreateNewPeriod(period(11))).toBe(false)
  })
  it('is allowed once the twelfth month is estimated or read', () => {
    const estimated = period(12)
    estimated.months[11].common.estimatedKeys = ['waterConsumption.mainMeter']
    expect(canCreateNewPeriod(estimated)).toBe(true)
    expect(canCreateNewPeriod(period(12))).toBe(true)
  })
})

describe('settlementState', () => {
  it('is provisional before the twelfth month exists', () => {
    expect(settlementState(period(11))).toBe('provisional')
  })
  it('is estimated while the twelfth month is estimated', () => {
    const file = period()
    file.months[11].common.estimatedKeys = ['waterConsumption.mainMeter']
    expect(settlementState(file)).toBe('estimated')
  })
  it('is estimated for a schema v2 twelfth month holding estimated: true', () => {
    const file = period(12)
    file.months[11].common.estimated = true
    expect(settlementState(file)).toBe('estimated')
    expect(canClose(file)).toBe(false)
  })
  it('is no longer estimated once the last estimated key is confirmed', () => {
    const file = period(12)
    file.months[11].common.estimatedKeys = []
    expect(settlementState(file)).not.toBe('estimated')
    expect(closeChecks(file).noneEstimated).toBe(true)
  })
  it('is read once the twelfth month has its reading date and the period is open', () => {
    expect(settlementState(period())).toBe('read')
  })
  it('is provisional for a twelfth month without reading date nor estimate', () => {
    const file = period()
    delete file.months[11].common.endDate
    expect(settlementState(file)).toBe('provisional')
  })
  it('is final once closed', () => {
    expect(settlementState(period(12, { closedOn: '2027-10-11' }))).toBe('final')
  })
})
