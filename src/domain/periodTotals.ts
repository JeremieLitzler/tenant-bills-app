// The period totals, balance, settlement and next advance (docs/reference/sheet-formulas.md,
// "Settlement"). Computed from the month figures, Vue-free.
import type { MonthEntry } from './periodFile'
import type { MonthFigures } from './periodFigures'
import { roundCents, sum, type Figure } from './figures/figureMath'

export type SettlementDirection = 'landlordToTenant' | 'tenantToLandlord'

export interface PeriodTotals {
  advancesReceived: number
  waterConsumptionTenant: Figure
  waterTreatmentTenant: Figure
  electricityTenant: Figure
  waterSoftenerTenant: Figure
  internetTenant: Figure
  heatPumpMaintenanceTenant: Figure
  totalTenantShares: Figure
  balance: Figure
  // True when a month share was uncomputable and counted as 0: the totals and balance lean in the tenant's favour.
  provisional: boolean
  settlementAmount: Figure
  settlementDirection: SettlementDirection | undefined
  // The total tenant shares / 12: exact, then rounded up to the euro.
  averageAdvance: Figure
  nextAdvance: Figure
}

const MONTHS_PER_PERIOD = 12

// An uncomputable month share counts as 0; `periodTotals` flags it as `provisional`, so it is never a silent zero.
function total(shares: Figure[]): number {
  return sum(shares.map((share) => share ?? 0))
}

export function periodTotals(entries: readonly MonthEntry[], months: MonthFigures[]): PeriodTotals {
  // The tenant pays the whole heat pump maintenance bill.
  const columns = [
    months.map((m) => m.waterConsumption.tenantShare),
    months.map((m) => m.waterTreatment.tenantShare),
    months.map((m) => m.electricity.tenantShare),
    months.map((m) => m.waterSoftener.tenantShare),
    months.map((m) => m.internet.tenantShare),
    months.map((m) => m.heatPumpMaintenance.bill),
  ]
  const [
    waterConsumptionTenant,
    waterTreatmentTenant,
    electricityTenant,
    waterSoftenerTenant,
    internetTenant,
    heatPumpMaintenanceTenant,
  ] = columns.map(total)
  // The flag reads the very shares the total sums, so the two cannot disagree.
  const totalTenantShares = sum(columns.flat().map((share) => share ?? 0))
  const provisional = columns.some((shares) => shares.includes(undefined))
  const advancesReceived = sum(entries.map((e) => e.common.tenantBillAdvance))
  // Rounded to cents, so float noise (1e-14) never names a debtor for a 0.00 settlement.
  const balance = roundCents(advancesReceived - totalTenantShares)
  return {
    advancesReceived,
    waterConsumptionTenant,
    waterTreatmentTenant,
    electricityTenant,
    waterSoftenerTenant,
    internetTenant,
    heatPumpMaintenanceTenant,
    totalTenantShares,
    balance,
    provisional,
    settlementAmount: Math.abs(balance),
    settlementDirection: balance > 0 ? 'landlordToTenant' : 'tenantToLandlord',
    averageAdvance: totalTenantShares / MONTHS_PER_PERIOD,
    // Whole cents, so a float residue such as 600.0000000001 does not push an exact total up a euro.
    nextAdvance: Math.ceil(Math.round(totalTenantShares * 100) / (MONTHS_PER_PERIOD * 100)),
  }
}
