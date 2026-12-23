// A period id is its file name stem and its `periodName` (ADR 0015). Vue-free.

// "YYYY-MM-DD_YYYY-MM-DD", the span of the period; "YYYY-YYYY" until schema v3 is discontinued.
const DATE_SPAN = /^(\d{4})-(\d{2})-(\d{2})_(\d{4})-(\d{2})-(\d{2})$/

// The old `YYYY-YYYY` id. Goes with schema v3.
export const YEAR_SPAN = /^(\d{4})-(\d{4})$/

export const isPeriodId = (value: unknown): value is string =>
  typeof value === 'string' && (YEAR_SPAN.test(value) || DATE_SPAN.test(value))

// What the screens show: "14/09/2026 - 12/09/2027" for a date span, anything else as it is.
export const periodLabel = (id: string): string => id.replace(DATE_SPAN, '$3/$2/$1 - $6/$5/$4')
