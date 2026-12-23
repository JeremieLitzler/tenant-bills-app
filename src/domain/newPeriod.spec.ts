import { describe, expect, it } from 'vitest'

import { checkNewPeriod, newPeriodFile, newPeriodId } from './newPeriod'

const valid = {
  tenantName: ' Jane ',
  landlordName: ' John and Mary ',
  monthlyTenantBillAdvance: '80',
  heatPumpInvoiceEstimate: '0',
  startDate: '2026-09-15',
}

describe('checkNewPeriod', () => {
  it('returns the typed values, the name trimmed', () => {
    expect(checkNewPeriod(valid)).toEqual({
      values: {
        tenantName: 'Jane',
        landlordName: 'John and Mary',
        monthlyTenantBillAdvance: 80,
        heatPumpInvoiceEstimate: 0,
        startDate: '2026-09-15',
      },
    })
  })

  it.each([
    ['tenantName', ' '],
    ['monthlyTenantBillAdvance', '0'],
    ['monthlyTenantBillAdvance', ''],
    ['heatPumpInvoiceEstimate', '-1'],
    ['startDate', ''],
    ['startDate', '2026-13-45'],
  ])('names %s when it is %j', (field, value) => {
    expect(checkNewPeriod({ ...valid, [field]: value })).toEqual({ invalid: field })
  })
})

// Expected ends worked out by hand on a calendar: the month end-date rule applied twelve times.
describe('newPeriodId', () => {
  it.each([
    ['2026-09-14', '2026-09-14_2027-09-12'],
    ['2027-01-01', '2027-01-01_2028-01-15'],
    ['2027-04-01', '2027-04-01_2028-04-15'],
    ['2028-02-29', '2028-02-29_2029-02-15'],
  ])('names a period starting %s after its span', (startDate, name) => {
    expect(newPeriodId(startDate)).toBe(name)
  })
})

describe('newPeriodFile heat pump', () => {
  const values = {
    tenantName: 'Jane',
    landlordName: 'John',
    monthlyTenantBillAdvance: 80,
    startDate: '2026-09-15',
  }

  it('fills the first month with the first share and keeps the annual estimate at the top level', () => {
    const file = newPeriodFile('2026-2027', { ...values, heatPumpInvoiceEstimate: 154 })
    expect(file.months).toHaveLength(1)
    expect(file.months[0].heatPumpMaintenance.billedAmount).toBe(12.83)
    expect(file.heatPumpInvoiceEstimate).toBe(154)
  })

  it('leaves the month without a heat pump amount when the estimate is 0', () => {
    const file = newPeriodFile('2026-2027', { ...values, heatPumpInvoiceEstimate: 0 })
    expect(file.months[0].heatPumpMaintenance).toEqual({})
  })
})

describe('empty landlord name', () => {
  it('is accepted at creation and written as an empty string', () => {
    const checked = checkNewPeriod({ ...valid, landlordName: ' ' })
    if (!('values' in checked)) throw new Error('refused')
    expect(checked.values.landlordName).toBe('')
    expect(
      JSON.parse(JSON.stringify(newPeriodFile('2026-2027', checked.values))).landlordName,
    ).toBe('')
  })
})

describe('newPeriodFile landlord name', () => {
  it('writes the landlord name next to the tenant name, under the current schema version', () => {
    const file = newPeriodFile('2026-2027', {
      tenantName: 'Jane',
      landlordName: 'John and Mary',
      monthlyTenantBillAdvance: 80,
      heatPumpInvoiceEstimate: 0,
      startDate: '2026-09-15',
    })
    expect(file.landlordName).toBe('John and Mary')
    expect(file.schemaVersion).toBe(4)
    expect(file).not.toHaveProperty('previousPeriodId')
  })
})

describe('newPeriodFile chain', () => {
  it('links to the previous period', () => {
    const file = newPeriodFile(
      '2027-09-12_2028-09-10',
      { ...valid, monthlyTenantBillAdvance: 80, heatPumpInvoiceEstimate: 0 },
      '2026-09-14_2027-09-12',
    )
    expect(file.previousPeriodId).toBe('2026-09-14_2027-09-12')
  })
})
