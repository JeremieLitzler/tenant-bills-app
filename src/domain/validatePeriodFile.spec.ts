import { describe, expect, it } from 'vitest'

import golden from '@tests/fixtures/golden-period.json'
import { validPeriodJson } from '@tests/helpers/periodFile'
import { validatePeriodFile } from './validatePeriodFile'

const PERIOD_ID = '2026-2027'
const problemsOf = (raw: unknown) => validatePeriodFile(raw).problems.map((p) => p.code)
const warningsOf = (raw: unknown) => validatePeriodFile(raw).warnings.map((w) => w.code)
const monthsReportedFor = (raw: unknown, code: string) => {
  const { problems, warnings } = validatePeriodFile(raw)
  return [...problems, ...warnings].find((p) => p.code === code)?.months
}
// The fixture months are empty, so none has a tariff mode or a subscription unit yet.
const withChoices = (raw: ReturnType<typeof validPeriodJson>) => {
  for (const month of raw.months) {
    Object.assign(month.electricity, { tariffMode: 'base', subscriptionUnit: 'day' })
  }
  return raw
}

describe('validatePeriodFile', () => {
  it('accepts a valid file with no problem', () => {
    const result = validatePeriodFile(validPeriodJson())

    expect(result.problems).toEqual([])
    expect(result.file?.periodName).toBe(PERIOD_ID)
    expect(result.file?.months).toHaveLength(12)
  })

  it('accepts the golden period fixture, a closed schema 4 first period', () => {
    const { file, problems } = validatePeriodFile(golden)

    expect(problems).toEqual([])
    expect(file).toMatchObject({
      schemaVersion: 4,
      periodName: '2025-09-14_2026-09-12',
      closedOn: '2026-09-12',
    })
    expect(file).not.toHaveProperty('previousPeriodId')
  })

  it('accepts the optional common.estimatedKeys, empty or not, and a schema v2 estimated flag', () => {
    const raw = validPeriodJson()
    Object.assign(raw.months[11].common, { estimatedKeys: ['waterConsumption.mainMeter'] })
    Object.assign(raw.months[10].common, { estimatedKeys: [] })
    Object.assign(raw.months[9].common, { estimated: true })
    expect(problemsOf(raw)).toEqual([])
  })

  it('refuses an estimatedKeys that is not a list of strings', () => {
    for (const bad of ['waterConsumption.mainMeter', [1], { a: 1 }, null]) {
      const raw = validPeriodJson()
      Object.assign(raw.months[11].common, { estimatedKeys: bad })
      expect(problemsOf(raw)).toEqual(['estimated-keys'])
    }
  })

  it('loads a file without a landlord name, and one with it, without a problem (#243)', () => {
    const raw = validPeriodJson()
    delete (raw as Record<string, unknown>).landlordName
    expect(problemsOf(raw)).toEqual([])
    expect(problemsOf({ ...raw, landlordName: 'John and Mary' })).toEqual([])
  })

  it.each([
    ['older than 2 (schemaVersion 1)', 1],
    ['unknown (0)', 0],
    ['newer than the app', 5],
    ['not an integer', '2'],
  ])('flags a schemaVersion %s but keeps the file', (_label, schemaVersion) => {
    const result = validatePeriodFile({ ...validPeriodJson(), schemaVersion })

    expect(result.problems).toEqual([{ code: 'schema-version' }])
    expect(result.file).toBeDefined()
  })

  it('flags an open schemaVersion 2 or 3 file, not a closed one, and accepts 4', () => {
    const v2 = { ...validPeriodJson(), schemaVersion: 2 }

    expect(problemsOf(v2)).toEqual(['schema-version'])
    expect(problemsOf({ ...v2, closedOn: '2027-09-10' })).toEqual([])
    expect(problemsOf({ ...v2, schemaVersion: 3 })).toEqual(['schema-version'])
    expect(problemsOf({ ...v2, schemaVersion: 3, closedOn: '2027-09-10' })).toEqual([])
    expect(problemsOf({ ...v2, schemaVersion: 4 })).toEqual([])
  })

  it('accepts a period starting in any month, with fewer than twelve months', () => {
    const raw = validPeriodJson()
    raw.months = raw.months.slice(0, 1)
    raw.months[0].month = '2026-04'

    expect(problemsOf(raw)).toEqual([])
  })

  it('flags an empty months array', () => {
    const raw = validPeriodJson()
    raw.months = []

    expect(problemsOf(raw)).toEqual(['months'])
  })

  it('flags more than twelve months', () => {
    const raw = validPeriodJson()
    raw.months.push({ ...raw.months[11], month: '2027-09' })

    expect(problemsOf(raw)).toEqual(['months'])
  })

  it('flags months in the wrong order', () => {
    const raw = validPeriodJson()
    raw.months.reverse()

    expect(problemsOf(raw)).toEqual(['months'])
  })

  it('flags a duplicated month', () => {
    const raw = validPeriodJson()
    raw.months[1].month = raw.months[0].month

    expect(problemsOf(raw)).toEqual(['months'])
  })

  it('flags a month that is not a "YYYY-MM"', () => {
    const raw = validPeriodJson()
    raw.months[2].month = '2026-13'

    expect(problemsOf(raw)).toEqual(['months'])
  })

  it('flags a month lacking one of the seven sections', () => {
    const raw = validPeriodJson()
    delete (raw.months[3] as Partial<(typeof raw.months)[number]>).internet

    expect(problemsOf(raw)).toEqual(['sections'])
  })

  it('reports a missing section even when the months are also wrong', () => {
    const raw = validPeriodJson()
    delete (raw.months[3] as Partial<(typeof raw.months)[number]>).internet
    raw.months.reverse()

    expect(problemsOf(raw)).toEqual(['months', 'sections'])
  })

  it('does not require tenantBillAdvance in a month', () => {
    const raw = validPeriodJson()
    raw.months[3].common = {} as { tenantBillAdvance: number }

    expect(problemsOf(raw)).toEqual([])
  })

  it('flags a month whose endDate is before its startDate', () => {
    const raw = validPeriodJson()
    Object.assign(raw.months[2].common, { startDate: '2026-12-12', endDate: '2026-12-11' })

    expect(problemsOf(raw)).toEqual(['end-before-start'])
  })

  it('reports end-before-start once, naming every month at fault', () => {
    const raw = validPeriodJson()
    for (const month of raw.months.slice(0, 2)) {
      Object.assign(month.common, { startDate: '2026-12-12', endDate: '2026-12-11' })
    }

    expect(problemsOf(raw)).toEqual(['end-before-start'])
    expect(monthsReportedFor(raw, 'end-before-start')).toEqual([
      raw.months[0].month,
      raw.months[1].month,
    ])
  })

  it('names the month at fault for each month rule', () => {
    const raw = validPeriodJson()
    const [m0, m1, m2, m3] = raw.months
    delete (m0 as Partial<typeof m0>).internet
    Object.assign(m1.waterConsumption, { mainMeter: 1.5 })
    Object.assign(m2.common, { estimatedKeys: 'nope' })
    m3.month = '2026-13'

    expect(monthsReportedFor(raw, 'sections')).toEqual([m0.month])
    expect(monthsReportedFor(raw, 'water-index')).toEqual([m1.month])
    expect(monthsReportedFor(raw, 'estimated-keys')).toEqual([m2.month])
    expect(monthsReportedFor(raw, 'months')).toEqual(['2026-13'])
  })

  it('names the later month of a duplicate, and the position of an entry without a month', () => {
    const raw = validPeriodJson()
    raw.months[1].month = raw.months[0].month
    delete (raw.months[4] as Partial<(typeof raw.months)[number]>).month

    expect(monthsReportedFor(raw, 'months')).toEqual([
      raw.months[1].month,
      '#5',
      raw.months[5].month,
    ])
  })

  it('names no month for a wrong number of months, nor for closed-on and schema-version', () => {
    const raw = { ...validPeriodJson(), closedOn: 'nope', schemaVersion: 1 }
    raw.months = []

    expect(validatePeriodFile(raw).problems).toEqual([
      { code: 'schema-version' },
      { code: 'months', months: [] },
      { code: 'closed-on' },
    ])
  })

  it('names the months whose tariff mode or subscription unit is wrong', () => {
    const raw = withChoices(validPeriodJson())
    Object.assign(raw.months[1].electricity, { tariffMode: 'peak' })
    Object.assign(raw.months[2].electricity, { subscriptionUnit: 'week' })

    expect(monthsReportedFor(raw, 'invalid-tariff-mode')).toEqual([raw.months[1].month])
    expect(monthsReportedFor(raw, 'invalid-subscription-unit')).toEqual([raw.months[2].month])
  })

  it.each([
    ['equal', '2026-12-11', '2026-12-11'],
    ['ordered', '2026-11-11', '2026-12-11'],
    ['startDate absent', undefined, '2026-12-11'],
    ['endDate absent', '2026-11-11', undefined],
  ])('does not flag dates that are %s', (_label, startDate, endDate) => {
    const raw = validPeriodJson()
    Object.assign(raw.months[2].common, { startDate, endDate })

    expect(problemsOf(raw)).toEqual([])
  })

  it.each([
    ['tariffMode absent', 'tariffMode', undefined, 'invalid-tariff-mode'],
    ['tariffMode unknown', 'tariffMode', 'peak', 'invalid-tariff-mode'],
    ['subscriptionUnit absent', 'subscriptionUnit', undefined, 'invalid-subscription-unit'],
    ['subscriptionUnit unknown', 'subscriptionUnit', 'week', 'invalid-subscription-unit'],
  ])(
    'warns about a month with %s, once, without making the file read-only',
    (_label, key, value, code) => {
      const raw = withChoices(validPeriodJson())
      for (const month of raw.months.slice(0, 2)) {
        Object.assign(month.electricity, { [key]: value })
      }

      expect(warningsOf(raw)).toEqual([code])
      expect(problemsOf(raw)).toEqual([])
    },
  )

  it.each([
    ['base', 'day'],
    ['hchp', 'month'],
  ])(
    'does not warn about tariffMode %s with subscriptionUnit %s',
    (tariffMode, subscriptionUnit) => {
      const raw = validPeriodJson()
      for (const month of raw.months)
        Object.assign(month.electricity, { tariffMode, subscriptionUnit })

      expect(warningsOf(raw)).toEqual([])
    },
  )

  it('flags a non-integer water index', () => {
    const raw = validPeriodJson()
    Object.assign(raw.months[0].waterConsumption, { mainMeter: 533117.5 })

    expect(problemsOf(raw)).toEqual(['water-index'])
  })

  it('accepts integer water indexes, including a previous index', () => {
    const raw = validPeriodJson()
    Object.assign(raw.months[0].waterConsumption, {
      mainMeterPrevious: 525690,
      mainMeter: 533117,
    })

    expect(problemsOf(raw)).toEqual([])
  })

  it.each(['31/08/2027', '2027-02-30', 'nope'])('flags a closedOn of %s', (closedOn) => {
    expect(problemsOf({ ...validPeriodJson(), closedOn })).toEqual(['closed-on'])
  })

  it('accepts a well-formed closedOn', () => {
    expect(problemsOf({ ...validPeriodJson(), closedOn: '2027-08-31' })).toEqual([])
  })

  it('reports every broken rule at once', () => {
    const raw = { ...validPeriodJson(), schemaVersion: 9, closedOn: 'nope' }
    raw.months = []

    expect(problemsOf(raw)).toEqual(['schema-version', 'months', 'closed-on'])
  })

  it.each([
    ['null', null],
    ['an array', []],
    ['a string', 'hello'],
    ['an object without months', { schemaVersion: 2, periodName: PERIOD_ID }],
    ['an object without periodName', { schemaVersion: 2, months: [] }],
  ])('has no file for %s (unreadable)', (_label, raw) => {
    expect(validatePeriodFile(raw).file).toBeUndefined()
  })
})
