// The lines of the period table, in display order: one definition per row, reused by the "Saisie du
// mois" form (F6). A line is an input of the period file or a computed figure. More sections join
// as their figures land (F4).
import {
  ELECTRICITY_TARIFFS,
  TARIFFS_BY_MODE,
  type ElectricityTariff,
} from '@/domain/electricityTariffs'
import type { MonthFigures } from '@/domain/periodFigures'
import type { Figure } from '@/domain/figures/figureMath'
import type { PeriodTotals } from '@/domain/periodTotals'
import {
  TARIFF_MODES,
  type MonthEntry,
  type SectionInputs,
  type SectionName,
} from '@/domain/periodFile'
import { fr } from '@/i18n/fr'

export type LineKind = 'date' | 'int' | 'money' | 'number' | 'litres' | 'm3' | 'text'

type FigureSection =
  'waterConsumption' | 'waterTreatment' | 'waterSoftener' | 'electricity' | 'internet'

export interface PeriodLine {
  id: string
  section: SectionName
  label: string
  kind: LineKind
  computed: boolean
  // The tariff of an electricity line that only applies in one tariff mode (empty in the other).
  tariff?: ElectricityTariff
  // The cell's value: as stored in the month (docs/period-file.md) or from the figures (computed).
  read: (entry: MonthEntry, figures: MonthFigures) => string | number | undefined
  // The line's period total: only the advance has one. A section's total is on its header row.
  total?: (totals: PeriodTotals) => Figure
}

// The tenant share total of a section, shown on its header row so a closed section still shows it.
const SECTION_TOTALS: Partial<Record<SectionName, (totals: PeriodTotals) => Figure>> = {
  waterConsumption: (t) => t.waterConsumptionTenant,
  waterTreatment: (t) => t.waterTreatmentTenant,
  waterSoftener: (t) => t.waterSoftenerTenant,
  electricity: (t) => t.electricityTenant,
  internet: (t) => t.internetTenant,
  heatPumpMaintenance: (t) => t.heatPumpMaintenanceTenant,
}

export const SECTIONS = (
  [
    'common',
    'waterConsumption',
    'waterTreatment',
    'waterSoftener',
    'electricity',
    'internet',
    'heatPumpMaintenance',
  ] as const
).map((id) => ({
  id,
  label: fr.period.table.sections[id],
  total: SECTION_TOTALS[id],
}))

const labelOf = (id: string) => fr.period.table.lines[id as keyof typeof fr.period.table.lines]

function input<S extends SectionName>(
  section: S,
  key: keyof SectionInputs[S] & string,
  kind: LineKind,
  tariff?: ElectricityTariff,
): PeriodLine {
  const id = `${section}.${key}`
  return {
    id,
    section,
    label: labelOf(id),
    kind,
    computed: false,
    tariff,
    // Safe: every input is a number or a string. A malformed read-only month may lack the section.
    read: (entry) => (entry[section] as Record<string, string | number> | undefined)?.[key],
  }
}

function computed(
  section: FigureSection,
  key: string,
  kind: LineKind,
  tariff?: ElectricityTariff,
): PeriodLine {
  const id = `${section}.${key}`
  return {
    id,
    section,
    label: labelOf(id),
    kind,
    computed: true,
    tariff,
    read: (_entry, figures) =>
      (figures[section] as unknown as Record<string, number | undefined>)[key],
  }
}

// Per meter, per tariff: previous index, current index, then the delta.
const electricityMeterLines = (['main', 'studio'] as const).flatMap((meter) =>
  ELECTRICITY_TARIFFS.flatMap((tariff) => [
    input('electricity', `${meter}${tariff}Previous`, 'number', tariff),
    input('electricity', `${meter}${tariff}`, 'number', tariff),
    computed(
      'electricity',
      `delta${meter === 'main' ? 'Main' : 'Studio'}${tariff}`,
      'number',
      tariff,
    ),
  ]),
)

export const LINES: PeriodLine[] = [
  input('common', 'startDate', 'date'),
  input('common', 'endDate', 'date'),
  input('common', 'landlordOccupants', 'int'),
  input('common', 'tenantOccupants', 'int'),
  { ...input('common', 'tenantBillAdvance', 'money'), total: (t) => t.advancesReceived },
  input('waterConsumption', 'mainMeterPrevious', 'litres'),
  input('waterConsumption', 'mainMeter', 'litres'),
  computed('waterConsumption', 'deltaMain', 'm3'),
  input('waterConsumption', 'studioUnsoftenedMeterPrevious', 'litres'),
  input('waterConsumption', 'studioUnsoftenedMeter', 'litres'),
  computed('waterConsumption', 'deltaStudioUnsoftened', 'm3'),
  input('waterConsumption', 'studioSoftenedMeterPrevious', 'litres'),
  input('waterConsumption', 'studioSoftenedMeter', 'litres'),
  computed('waterConsumption', 'deltaStudioSoftened', 'm3'),
  input('waterConsumption', 'pricePerM3', 'number'),
  input('waterConsumption', 'resourceWithdrawalFee', 'number'),
  input('waterConsumption', 'drinkingWaterFee', 'number'),
  input('waterConsumption', 'networkPerformanceFee', 'number'),
  input('waterConsumption', 'subscription', 'money'),
  input('waterConsumption', 'vat', 'number'),
  computed('waterConsumption', 'landlordShare', 'money'),
  computed('waterConsumption', 'tenantShare', 'money'),
  computed('waterConsumption', 'bill', 'money'),
  input('waterTreatment', 'monthlySubscriptionDistributor', 'money'),
  input('waterTreatment', 'monthlySubscriptionCommunity', 'money'),
  input('waterTreatment', 'collectionConsumptionDistributor', 'number'),
  input('waterTreatment', 'collectionConsumptionCommunity', 'number'),
  input('waterTreatment', 'sanitationPerformance', 'number'),
  input('waterTreatment', 'vat', 'number'),
  computed('waterTreatment', 'landlordShare', 'money'),
  computed('waterTreatment', 'tenantShare', 'money'),
  computed('waterTreatment', 'bill', 'money'),
  input('waterSoftener', 'description', 'text'),
  input('waterSoftener', 'quantity', 'number'),
  input('waterSoftener', 'unitPrice', 'money'),
  computed('waterSoftener', 'landlordShare', 'money'),
  computed('waterSoftener', 'tenantShare', 'money'),
  input('electricity', 'tariffMode', 'text'),
  input('electricity', 'subscriptionUnit', 'text'),
  ...electricityMeterLines,
  input('electricity', 'excisePerKwh', 'number'),
  input('electricity', 'kwhPriceBase', 'number', 'Base'),
  input('electricity', 'kwhPriceHc', 'number', 'Hc'),
  input('electricity', 'kwhPriceHp', 'number', 'Hp'),
  input('electricity', 'subscriptionPerUnit', 'money'),
  computed('electricity', 'subscriptionUnits', 'number'),
  input('electricity', 'ctaTax', 'money'),
  input('electricity', 'vat', 'number'),
  computed('electricity', 'landlordShare', 'money'),
  computed('electricity', 'tenantShare', 'money'),
  computed('electricity', 'bill', 'money'),
  input('internet', 'billedAmount', 'money'),
  computed('internet', 'landlordShare', 'money'),
  computed('internet', 'tenantShare', 'money'),
  input('heatPumpMaintenance', 'billedAmount', 'money'),
]

// The text of a period total: empty without a total, "—" when a month is uncomputable.
export function formatTotal(
  total: ((totals: PeriodTotals) => Figure) | undefined,
  kind: LineKind,
  totals: PeriodTotals,
): string {
  if (!total) return ''
  const value = total(totals)
  return value === undefined ? fr.period.table.empty : formatValue(kind, value)
}

// Whether the line is a tariff line the month's tariff mode does not read. Without a mode no
// tariff is ruled out; an unknown mode (a hand-edited file, see `invalid-tariff-mode`) is no mode.
export function isInactiveTariffLine(line: PeriodLine, entry: MonthEntry): boolean {
  const mode = entry.electricity?.tariffMode
  if (!line.tariff || !mode || !TARIFF_MODES.includes(mode)) return false
  return !(TARIFFS_BY_MODE[mode] as readonly ElectricityTariff[]).includes(line.tariff)
}

const FORMATS: Record<Exclude<LineKind, 'date' | 'int' | 'text'>, Intl.NumberFormatOptions> = {
  money: { style: 'currency', currency: 'EUR' },
  number: { maximumFractionDigits: 5 },
  litres: { maximumFractionDigits: 0 },
  m3: { minimumFractionDigits: 3 },
}

// A value as the table shows it. A water index is stored and shown in litres, a delta in m³.
export function formatValue(kind: LineKind, value: string | number): string {
  if (kind === 'date') return String(value).split('-').reverse().join('/')
  if (kind === 'int') return String(value)
  if (kind === 'text')
    return fr.period.table.values[value as keyof typeof fr.period.table.values] ?? String(value)
  return Number(value).toLocaleString('fr-FR', FORMATS[kind])
}

// Whether the landlord can type in the cell: an input the month's tariff mode reads.
export const isEditableLine = (line: PeriodLine, entry: MonthEntry) =>
  !line.computed && !isInactiveTariffLine(line, entry)

// The text the editor starts with: as shown, but a number has no
// currency or grouping, so what is typed parses back.
export function editText(line: PeriodLine, value: string | number | undefined): string {
  if (value === undefined) return ''
  if (line.kind === 'date' || line.kind === 'int' || line.kind === 'text') {
    return formatValue(line.kind, value)
  }
  return String(value).replace('.', ',')
}

// The value a typed text stands for: `null` for an empty text (removes the value), `undefined` for
// a text that is not a valid value (nothing is saved). A water index is whole litres.
export function parseValue(line: PeriodLine, text: string): string | number | null | undefined {
  const typed = text.trim()
  if (typed === '') return null
  if (line.kind === 'text') {
    const values = fr.period.table.values
    const known = (Object.keys(values) as (keyof typeof values)[]).find(
      (key) => values[key].toLowerCase() === typed.toLowerCase(),
    )
    return known ?? (line.id === 'waterSoftener.description' ? typed : undefined)
  }
  if (line.kind === 'date') {
    const [, day, month, year] = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(typed) ?? []
    return year ? `${year}-${month}-${day}` : undefined
  }
  if (line.kind === 'int') return /^\d+$/.test(typed) ? Number(typed) : undefined
  const number = Number(typed.replace(',', '.'))
  if (!Number.isFinite(number)) return undefined
  return line.kind === 'litres' && !Number.isInteger(number) ? undefined : number
}

// The text a form field starts with. A date keeps the stored "YYYY-MM-DD", which a native date
// input shows in the user's own format.
export function fieldText(line: PeriodLine, value: string | number | undefined): string {
  return line.kind === 'date' ? String(value ?? '') : editText(line, value)
}

// The value a field text stands for, as `parseValue` gives it (`null` removes, `undefined` is no
// valid value).
export function parseField(line: PeriodLine, text: string): string | number | null | undefined {
  return line.kind === 'date' ? text || null : parseValue(line, text)
}

// The phone keyboard of a field: digits for a count, a decimal pad for an amount or an index.
export function inputMode(kind: LineKind): 'numeric' | 'decimal' | undefined {
  if (kind === 'int') return 'numeric'
  return kind === 'text' || kind === 'date' ? undefined : 'decimal'
}

// "2026-09" as "septembre 2026". Read in UTC so the local time zone cannot shift the month.
export function monthLabel(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number - 1, 1)).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// Month columns of the period table and the settlement (desktop): capped at 9rem, 7rem minimum, so a
// period with few months is not stretched. The months not yet initialised are dashed ghost columns up to 12.
export const MONTH_COLUMN = 'md:w-36 md:min-w-28'
export const GHOST_COLUMN = 'md:w-36 md:min-w-28 bg-muted/40 border-l border-dashed max-md:hidden'
export const ghostMonths = (initialised: number): number[] =>
  Array.from({ length: Math.max(0, 12 - initialised) }, (_, i) => i)
