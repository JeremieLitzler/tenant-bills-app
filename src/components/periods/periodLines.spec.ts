// Keeps the table's lines and French labels in step with the period file. A failure here means the
// file schema (src/domain/periodFile.ts) or the figures (src/domain/periodFigures.ts) changed:
// add the line to LINES and its label to fr.period.table.lines, or list the key in NOT_A_LINE.
import { describe, expect, it } from 'vitest'

import { computePeriodFigures } from '@/domain/periodFigures'
import { FIELD_CATALOGUE, type SectionName } from '@/domain/periodFile'
import { fr } from '@/i18n/fr'

import { validPeriodJson } from '@tests/helpers/periodFile'
import { formatTotal, isInactiveTariffLine, LINES, parseValue, SECTIONS } from './periodLines'

// Keys of a shown section that are deliberately not a table line, each with its reason.
const NOT_A_LINE: Record<string, string> = {
  'common.estimated': 'a flag of the estimated twelfth month, not a figure (docs/period-file.md)',
  'common.estimatedKeys': 'the keys still estimated on the twelfth month, not a figure',
}

// Computed figures that repeat an input line already shown, each with its reason.
const NOT_A_FIGURE_LINE: Record<string, string> = {
  'internet.bill': 'equals the internet.billedAmount line',
  'heatPumpMaintenance.bill': 'equals the heatPumpMaintenance.billedAmount line',
}

const lineIds = LINES.map((line) => line.id)
const sections = SECTIONS.map((section) => section.id as SectionName)

describe('period table lines', () => {
  it('has a line for every input key of every shown section', () => {
    const expected = sections.flatMap((section) =>
      Object.keys(FIELD_CATALOGUE[section]).map((key) => `${section}.${key}`),
    )
    const missing = expected.filter((id) => !lineIds.includes(id) && !(id in NOT_A_LINE))
    expect(missing).toEqual([])
  })

  it('has a line for every computed figure of every shown section', () => {
    const figures = computePeriodFigures(validPeriodJson() as never).months[0]
    const expected = sections.flatMap((section) =>
      Object.keys((figures as unknown as Record<string, object>)[section] ?? {}).map(
        (key) => `${section}.${key}`,
      ),
    )
    expect(expected.filter((id) => !lineIds.includes(id) && !(id in NOT_A_FIGURE_LINE))).toEqual([])
  })

  it('has a French label for every line, and no label without a line', () => {
    const labels = fr.period.table.lines as Record<string, string>
    expect(lineIds.filter((id) => !labels[id])).toEqual([])
    expect(Object.keys(labels).filter((id) => !lineIds.includes(id))).toEqual([])
  })

  it('has no duplicate line and a label for every section', () => {
    expect(new Set(lineIds).size).toBe(lineIds.length)
    expect(SECTIONS.filter((section) => !section.label)).toEqual([])
    expect(LINES.filter((line) => !sections.includes(line.section))).toEqual([])
  })
})

describe('parseValue', () => {
  const line = (id: string) => LINES.find((l) => l.id === id)!
  it.each([
    ['common.startDate', '01/09/2026', '2026-09-01'],
    ['common.startDate', '1/9', undefined],
    ['electricity.tariffMode', 'hc/hp', 'hchp'],
    ['electricity.tariffMode', 'nope', undefined],
    ['waterSoftener.description', 'Sel', 'Sel'],
    ['common.tenantBillAdvance', '70,5', 70.5],
    ['waterConsumption.mainMeter', '1235', 1235],
    ['waterConsumption.mainMeter', '1,5', undefined],
    ['common.landlordOccupants', '2,5', undefined],
    ['common.landlordOccupants', '  ', null],
  ])('%s typed "%s" is %j', (id, text, expected) => {
    expect(parseValue(line(id), text)).toBe(expected)
  })
})

describe('formatTotal', () => {
  const { totals } = computePeriodFigures(validPeriodJson() as never)
  const section = (id: string) => SECTIONS.find((x) => x.id === id)!

  it('is empty without a total', () => {
    expect(formatTotal(undefined, 'money', totals)).toBe('')
  })

  it('shows a total as money', () => {
    expect(formatTotal((t) => t.advancesReceived, 'money', totals)).toContain('€')
  })

  it('shows a dash for an uncomputable total, never a partial sum', () => {
    expect(
      formatTotal(section('internet').total, 'money', { ...totals, internetTenant: undefined }),
    ).toBe('—')
  })
})

describe('isInactiveTariffLine', () => {
  const hcLine = LINES.find((line) => line.tariff === 'Hc')!
  const entryWith = (tariffMode: unknown) =>
    ({ electricity: { tariffMode } }) as unknown as Parameters<typeof isInactiveTariffLine>[1]

  it('rules out the tariffs the mode does not read', () => {
    expect(isInactiveTariffLine(hcLine, entryWith('base'))).toBe(true)
    expect(isInactiveTariffLine(hcLine, entryWith('hchp'))).toBe(false)
  })

  it.each([undefined, 'peak', 'toString'])('rules out nothing for the mode %s', (mode) => {
    expect(isInactiveTariffLine(hcLine, entryWith(mode))).toBe(false)
  })
})
