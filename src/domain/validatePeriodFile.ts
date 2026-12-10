// The "Validation" rules of docs/period-file.md: a file breaking one opens read-only and the app
// never writes it. Vue-free.
import { FIELD_CATALOGUE, SUBSCRIPTION_UNITS, TARIFF_MODES } from './periodFile'
import type { PeriodFile } from './periodFile'

export const SUPPORTED_SCHEMA_VERSION = 3
// Still read: an open one is read-only until the landlord upgrades it (ADR 0013), a closed one is read as it is.
export const PREVIOUS_SCHEMA_VERSION = 2

// One code per rule, so the page can word the notice and a test can name the rule.
export type PeriodFileProblem =
  | 'schema-version'
  | 'months'
  | 'sections'
  | 'water-index'
  | 'estimated-keys'
  | 'closed-on'
  | 'end-before-start'

// Reported but not blocking: the month shows its fields and typing the value fixes it, so a file
// with one of these stays writable.
export type PeriodFileWarning = 'invalid-tariff-mode' | 'invalid-subscription-unit'

export interface PeriodFileValidation {
  // Undefined when the JSON is not shaped like a period file at all (unreadable).
  file: PeriodFile | undefined
  // Empty when the file can be written; otherwise the file opens read-only.
  problems: PeriodFileProblem[]
  warnings: PeriodFileWarning[]
}

const WATER_INDEX_KEYS = [
  'mainMeter',
  'studioUnsoftenedMeter',
  'studioSoftenedMeter',
  'mainMeterPrevious',
  'studioUnsoftenedMeterPrevious',
  'studioSoftenedMeterPrevious',
]
const SECTION_NAMES = Object.keys(FIELD_CATALOGUE)
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
const MAX_MONTHS = 12
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

type JsonObject = Record<string, unknown>

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRealDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = DATE_PATTERN.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

// One to twelve entries, each `month` a "YYYY-MM", unique and in order (strings of that shape
// compare like dates).
function hasValidMonths(months: unknown[]): boolean {
  return (
    months.length >= 1 &&
    months.length <= MAX_MONTHS &&
    months.every(
      (entry, index) =>
        isObject(entry) &&
        typeof entry.month === 'string' &&
        MONTH_PATTERN.test(entry.month) &&
        (index === 0 || (months[index - 1] as JsonObject).month! < entry.month),
    )
  )
}

function everyMonthHasSections(months: unknown[]): boolean {
  return months.every((entry) => isObject(entry) && SECTION_NAMES.every((s) => isObject(entry[s])))
}

function everyWaterIndexIsInteger(months: unknown[]): boolean {
  return months.every((entry) => {
    if (!isObject(entry) || !isObject(entry.waterConsumption)) return true
    const water = entry.waterConsumption
    return WATER_INDEX_KEYS.every((key) => water[key] === undefined || Number.isInteger(water[key]))
  })
}

// `estimatedKeys` is optional; when present it is a list of strings (the keys still estimated).
function everyEstimatedKeysIsAStringList(months: unknown[]): boolean {
  return months.every((entry) => {
    if (!isObject(entry) || !isObject(entry.common)) return true
    const keys = entry.common.estimatedKeys
    return keys === undefined || (Array.isArray(keys) && keys.every((k) => typeof k === 'string'))
  })
}

// A missing or malformed date is "not typed yet", not a problem; ISO dates compare like strings.
function someMonthEndsBeforeItStarts(months: unknown[]): boolean {
  return months.some((entry) => {
    if (!isObject(entry) || !isObject(entry.common)) return false
    const { startDate, endDate } = entry.common
    return isRealDate(startDate) && isRealDate(endDate) && endDate < startDate
  })
}

// Without these two inherited choices the electricity figures of the month cannot be computed.
function everyMonthHasElectricityChoice(
  months: unknown[],
  key: string,
  allowed: readonly string[],
): boolean {
  return months.every((entry) => {
    if (!isObject(entry) || !isObject(entry.electricity)) return true // reported as 'sections'
    return allowed.includes(entry.electricity[key] as string)
  })
}

// Only the two top-level keys the page and the state read are checked here; whether the rest of
// the file is sound is what `validatePeriodFile` reports as problems.
function isPeriodFileShaped(raw: unknown): raw is PeriodFile {
  return isObject(raw) && typeof raw.periodName === 'string' && Array.isArray(raw.months)
}

export function validatePeriodFile(raw: unknown): PeriodFileValidation {
  if (!isPeriodFileShaped(raw)) {
    return { file: undefined, problems: [], warnings: [] }
  }
  const months: unknown[] = raw.months
  const problems: PeriodFileProblem[] = []
  const isReadable =
    raw.schemaVersion === SUPPORTED_SCHEMA_VERSION ||
    (raw.schemaVersion === PREVIOUS_SCHEMA_VERSION && raw.closedOn !== undefined)
  if (!isReadable) problems.push('schema-version')
  if (!hasValidMonths(months)) problems.push('months')
  if (!everyMonthHasSections(months)) problems.push('sections')
  if (!everyWaterIndexIsInteger(months)) problems.push('water-index')
  if (!everyEstimatedKeysIsAStringList(months)) problems.push('estimated-keys')
  const closedOn: unknown = raw.closedOn
  if (closedOn !== undefined && !isRealDate(closedOn)) problems.push('closed-on')
  if (someMonthEndsBeforeItStarts(months)) problems.push('end-before-start')
  const warnings: PeriodFileWarning[] = []
  if (!everyMonthHasElectricityChoice(months, 'tariffMode', TARIFF_MODES)) {
    warnings.push('invalid-tariff-mode')
  }
  if (!everyMonthHasElectricityChoice(months, 'subscriptionUnit', SUBSCRIPTION_UNITS)) {
    warnings.push('invalid-subscription-unit')
  }
  return { file: raw, problems, warnings }
}
