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
  const shares: Figure[] = []
  const section = (share: (m: MonthFigures) => Figure) => {
    const values = months.map(share)
    shares.push(...values)
    return total(values)
  }
  const waterConsumptionTenant = section((m) => m.waterConsumption.tenantShare)
  const waterTreatmentTenant = section((m) => m.waterTreatment.tenantShare)
  const electricityTenant = section((m) => m.electricity.tenantShare)
  const waterSoftenerTenant = section((m) => m.waterSoftener.tenantShare)
  const internetTenant = section((m) => m.internet.tenantShare)
  // The tenant pays the whole heat pump maintenance bill.
  const heatPumpMaintenanceTenant = section((m) => m.heatPumpMaintenance.bill)
  const totalTenantShares = total([
    waterConsumptionTenant,
    waterTreatmentTenant,
    electricityTenant,
    waterSoftenerTenant,
    internetTenant,
    heatPumpMaintenanceTenant,
  ])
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
    provisional: shares.some((share) => share === undefined),
    settlementAmount: Math.abs(balance),
    settlementDirection: balance > 0 ? 'landlordToTenant' : 'tenantToLandlord',
    averageAdvance: totalTenantShares / MONTHS_PER_PERIOD,
    // Whole cents, so a float residue such as 600.0000000001 does not push an exact total up a euro.
    nextAdvance: Math.ceil(Math.round(totalTenantShares * 100) / (MONTHS_PER_PERIOD * 100)),
  }
}
