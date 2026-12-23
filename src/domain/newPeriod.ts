// The file "Nouvelle période" creates (docs/scenarios.md, Case 5): the top-level values and the
// first month only. Vue-free.
import { splitHeatPumpAnnual } from './heatPumpSplit'
import { suggestedEndDate } from './initializeMonth'
import { MAX_MONTHS } from './monthConstants'
import { FIELD_CATALOGUE } from './periodFile'
import type { MonthEntry, PeriodFile } from './periodFile'
import { SUPPORTED_SCHEMA_VERSION } from './validatePeriodFile'

export interface NewPeriodValues {
  tenantName: string
  landlordName: string
  monthlyTenantBillAdvance: number
  heatPumpInvoiceEstimate: number
  // "YYYY-MM-DD", may be in the past.
  startDate: string
}

// The period name (ADR 0015): the start date and the predicted end of the twelfth month, the month
// end-date rule applied twelve times.
export function newPeriodId(startDate: string): string {
  let end = startDate
  for (let month = 0; month < MAX_MONTHS; month++) end = suggestedEndDate(end)
  return `${startDate}_${end}`
}

export type NewPeriodField = Exclude<keyof NewPeriodValues, 'landlordName'>

// The creation form's raw texts against the rules of docs/scenarios.md, Case 5: a tenant name (the landlord name may stay empty and is then written as "", the print page warns), an advance
// above 0, a heat pump estimate of 0 or more, a real date. Returns the values, or the first bad field.
export function checkNewPeriod(
  raw: Record<keyof NewPeriodValues, string>,
): { values: NewPeriodValues } | { invalid: NewPeriodField } {
  const values: NewPeriodValues = {
    tenantName: raw.tenantName.trim(),
    landlordName: raw.landlordName.trim(),
    monthlyTenantBillAdvance: Number(raw.monthlyTenantBillAdvance),
    heatPumpInvoiceEstimate: Number(raw.heatPumpInvoiceEstimate),
    startDate: raw.startDate,
  }
  if (!values.tenantName) return { invalid: 'tenantName' }
  if (Number.isNaN(values.monthlyTenantBillAdvance) || values.monthlyTenantBillAdvance <= 0)
    return { invalid: 'monthlyTenantBillAdvance' }
  if (Number.isNaN(values.heatPumpInvoiceEstimate) || values.heatPumpInvoiceEstimate < 0)
    return { invalid: 'heatPumpInvoiceEstimate' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.startDate) || Number.isNaN(Date.parse(values.startDate))) {
    return { invalid: 'startDate' }
  }
  return { values }
}

// `previousPeriodId` is undefined for the first period of the studio: the key is then left out.
export function newPeriodFile(
  id: string,
  values: NewPeriodValues,
  previousPeriodId?: string,
): PeriodFile {
  const first = { month: values.startDate.slice(0, 7) } as Record<string, unknown>
  for (const section of Object.keys(FIELD_CATALOGUE)) first[section] = {}
  const month = first as unknown as MonthEntry
  Object.assign(month.common, {
    startDate: values.startDate,
    endDate: suggestedEndDate(values.startDate),
    tenantBillAdvance: 0,
  })
  if (values.heatPumpInvoiceEstimate > 0) {
    month.heatPumpMaintenance.billedAmount = splitHeatPumpAnnual(values.heatPumpInvoiceEstimate)[0]
  }
  return {
    schemaVersion: SUPPORTED_SCHEMA_VERSION,
    periodName: id,
    ...(previousPeriodId && { previousPeriodId }),
    tenantName: values.tenantName,
    landlordName: values.landlordName,
    monthlyTenantBillAdvance: values.monthlyTenantBillAdvance,
    heatPumpInvoiceEstimate: values.heatPumpInvoiceEstimate,
    months: [month],
  }
}
