import { describe, expect, it } from 'vitest'

import { validPeriodJson } from '@tests/helpers/periodFile'
import type { PeriodFile } from './periodFile'
import { serializePeriodFile } from './serializePeriodFile'

describe('serializePeriodFile', () => {
  it('writes the keys in the order of docs/period-file.md, Previous before current', () => {
    const json = validPeriodJson()
    Object.assign(json.months[0].common, {
      estimated: true,
      estimatedKeys: ['a.b'],
      startDate: '2026-09-12',
    })
    Object.assign(json.months[0].electricity, { mainBase: 2, mainBasePrevious: 1 })
    const text = serializePeriodFile(json as unknown as PeriodFile)
    const keys = (section: string) =>
      Object.keys(JSON.parse(text).months[0][section] as Record<string, unknown>)
    expect(keys('common')).toEqual(['startDate', 'tenantBillAdvance', 'estimated', 'estimatedKeys'])
    expect(keys('electricity')).toEqual(['mainBasePrevious', 'mainBase'])
  })

  it('ends with a newline and keeps unknown keys', () => {
    const json = { ...validPeriodJson(), extra: 1 }
    const text = serializePeriodFile(json as unknown as PeriodFile)
    expect(text.endsWith('}\n')).toBe(true)
    expect(JSON.parse(text).extra).toBe(1)
  })
})

describe('serializePeriodFile landlord name', () => {
  it('writes landlordName right after tenantName (#243)', () => {
    const file = {
      months: [],
      landlordName: 'John',
      periodName: '2026-2027',
      tenantName: 'Jane',
      schemaVersion: 3,
      monthlyTenantBillAdvance: 70,
    }
    expect(Object.keys(JSON.parse(serializePeriodFile(file as never)))).toEqual([
      'schemaVersion',
      'periodName',
      'tenantName',
      'landlordName',
      'monthlyTenantBillAdvance',
      'months',
    ])
  })
})

describe('serializePeriodFile previousPeriodId', () => {
  it('writes it with the other top-level keys, before months', () => {
    const file = { ...validPeriodJson(), schemaVersion: 4, previousPeriodId: '2025-2026' }
    const keys = Object.keys(JSON.parse(serializePeriodFile(file as never)))
    expect(keys.slice(0, 3)).toEqual(['schemaVersion', 'periodName', 'previousPeriodId'])
    expect(keys.at(-1)).toBe('months')
  })
})

describe('serializePeriodFile, landlordName always present', () => {
  it('writes "" for a file that has none, and keeps "" and a name as they are', () => {
    const json = validPeriodJson() as unknown as Record<string, unknown>
    delete json.landlordName
    const write = (file: unknown) => JSON.parse(serializePeriodFile(file as PeriodFile))
    expect(write(json).landlordName).toBe('')
    expect(Object.keys(write(json)).slice(0, 3)).toEqual([
      'schemaVersion',
      'periodName',
      'landlordName',
    ])
    expect(write({ ...json, landlordName: '' }).landlordName).toBe('')
    expect(write({ ...json, landlordName: 'John' }).landlordName).toBe('John')
  })
})
