// The "Validation" rules of docs/period-file.md: a file breaking one opens read-only and the app
// never writes it. Vue-free.
import { FIELD_CATALOGUE, SUBSCRIPTION_UNITS, TARIFF_MODES } from './periodFile'
import type { PeriodFile } from './periodFile'
import { isPeriodId } from './periodId'

export const SUPPORTED_SCHEMA_VERSION = 4
// Still read: an open one is read-only until the landlord upgrades it, a closed one is read as it is.
export const SCHEMA_VERSION_3 = 3
// Still read: an open one is read-only until the landlord upgrades it (ADR 0013), a closed one is read as it is.
export const PREVIOUS_SCHEMA_VERSION = 2

// One code per rule, so the page can word the notice and a test can name the rule.
export type PeriodFileProblemCode =
  | 'schema-version'
  | 'months'
  | 'sections'
  | 'water-index'
  | 'estimated-keys'
  | 'closed-on'
  | 'previous-period-id'
  | 'end-before-start'

// `months` names the months at fault ("YYYY-MM", or "#n" for an entry without one); absent for a
// rule not tied to a month; empty for a wrong number of months.
export interface PeriodFileProblem {
  code: PeriodFileProblemCode
  months?: string[]
}

// Reported but not blocking: the month shows its fields and typing the value fixes it, so a file
// with one of these stays writable.
export interface PeriodFileWarning {
  code: 'invalid-tariff-mode' | 'invalid-subscription-unit'
  months: string[]
}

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

export function isRealDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = DATE_PATTERN.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

// The label of a month entry in a message: its `month`, or its position when that is not a string.
const monthLabel = (entry: unknown, index: number): string =>
  isObject(entry) && typeof entry.month === 'string' ? entry.month : `#${index + 1}`

const monthsWhere = (months: unknown[], isAtFault: (entry: unknown, index: number) => boolean) =>
  months.flatMap((entry, index) => (isAtFault(entry, index) ? [monthLabel(entry, index)] : []))

// One to twelve entries, each `month` a "YYYY-MM", unique and in order (strings of that shape
// compare like dates). A wrong count names no month.
function monthsAtFault(months: unknown[]): string[] | undefined {
  const atFault = monthsWhere(
    months,
    (entry, index) =>
      !(
        isObject(entry) &&
        typeof entry.month === 'string' &&
        MONTH_PATTERN.test(entry.month) &&
        (index === 0 || (months[index - 1] as JsonObject).month! < entry.month)
      ),
  )
  return months.length < 1 || months.length > MAX_MONTHS || atFault.length ? atFault : undefined
}

const sectionsAtFault = (months: unknown[]) =>
  monthsWhere(
    months,
    (entry) => !isObject(entry) || !SECTION_NAMES.every((s) => isObject(entry[s])),
  )

const waterIndexAtFault = (months: unknown[]) =>
  monthsWhere(months, (entry) => {
    if (!isObject(entry) || !isObject(entry.waterConsumption)) return false
    const water = entry.waterConsumption
    return !WATER_INDEX_KEYS.every(
      (key) => water[key] === undefined || Number.isInteger(water[key]),
    )
  })

// `estimatedKeys` is optional; when present it is a list of strings (the keys still estimated).
const estimatedKeysAtFault = (months: unknown[]) =>
  monthsWhere(months, (entry) => {
    if (!isObject(entry) || !isObject(entry.common)) return false
    const keys = entry.common.estimatedKeys
    return !(
      keys === undefined ||
      (Array.isArray(keys) && keys.every((k) => typeof k === 'string'))
    )
  })

// The only problem an open schema v3 file may have and still take the edits queued for it before it
// became read-only: unsent, they would block its upgrade forever.
export function sendableProblems(
  file: Pick<PeriodFile, 'schemaVersion'>,
  problems: PeriodFileProblem[],
): PeriodFileProblem[] {
  return file.schemaVersion === SCHEMA_VERSION_3
    ? problems.filter((problem) => problem.code !== 'schema-version')
    : problems
}

// A missing or malformed date is "not typed yet", not a problem; ISO dates compare like strings.
const endsBeforeStart = (months: unknown[]) =>
  monthsWhere(months, (entry) => {
    if (!isObject(entry) || !isObject(entry.common)) return false
    const { startDate, endDate } = entry.common
    return isRealDate(startDate) && isRealDate(endDate) && endDate < startDate
  })

// Without these two inherited choices the electricity figures of the month cannot be computed.
function electricityChoiceAtFault(months: unknown[], key: string, allowed: readonly string[]) {
  return monthsWhere(months, (entry) => {
    if (!isObject(entry) || !isObject(entry.electricity)) return false // reported as 'sections'
    return !allowed.includes(entry.electricity[key] as string)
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
    ((raw.schemaVersion === SCHEMA_VERSION_3 || raw.schemaVersion === PREVIOUS_SCHEMA_VERSION) &&
      raw.closedOn !== undefined)
  if (!isReadable) problems.push({ code: 'schema-version' })
  const badMonths = monthsAtFault(months)
  if (badMonths) problems.push({ code: 'months', months: badMonths })
  const rules = [
    ['sections', sectionsAtFault],
    ['water-index', waterIndexAtFault],
    ['estimated-keys', estimatedKeysAtFault],
    ['end-before-start', endsBeforeStart],
  ] as const
  for (const [code, atFault] of rules) {
    const found = atFault(months)
    if (found.length) problems.push({ code, months: found })
  }
  const closedOn: unknown = raw.closedOn
  if (closedOn !== undefined && !isRealDate(closedOn)) problems.push({ code: 'closed-on' })
  // Only the form and the self-reference: the other file is not checked.
  const previous: unknown = raw.previousPeriodId
  if (previous !== undefined && (!isPeriodId(previous) || previous === raw.periodName)) {
    problems.push({ code: 'previous-period-id' })
  }
  const warnings: PeriodFileWarning[] = []
  const badTariff = electricityChoiceAtFault(months, 'tariffMode', TARIFF_MODES)
  if (badTariff.length) warnings.push({ code: 'invalid-tariff-mode', months: badTariff })
  const badUnit = electricityChoiceAtFault(months, 'subscriptionUnit', SUBSCRIPTION_UNITS)
  if (badUnit.length) warnings.push({ code: 'invalid-subscription-unit', months: badUnit })
  return { file: raw, problems, warnings }
}
