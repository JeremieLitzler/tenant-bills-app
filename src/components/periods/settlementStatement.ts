// The settlement figures as text, shared by the settlement page and the print route so the two
// can never disagree. Pure: the views only lay them out.
import type { Figure } from '@/domain/figures/figureMath'
import type { MonthFigures, PeriodFigures } from '@/domain/periodFigures'
import type { ReadonlyPeriodFile } from '@/domain/periodFile'
import { settlementState, type SettlementState } from '@/domain/periodState'
import { fr } from '@/i18n/fr'

import { formatTotal, formatValue, monthLabel, SECTIONS } from './periodLines'

export const money = (value: Figure) =>
  value === undefined ? fr.period.table.empty : formatValue('money', value)

// The tenant pays the whole heat pump maintenance bill.
const tenantShare = (month: MonthFigures, section: string) =>
  section === 'heatPumpMaintenance'
    ? month.heatPumpMaintenance.bill
    : (month[section as 'internet'] as { tenantShare: Figure }).tenantShare

export function settlementStatement(
  file: ReadonlyPeriodFile | undefined,
  figures: PeriodFigures | undefined,
) {
  const totals = figures?.totals
  // A read-only file can hold malformed entries: keep only the months that have a name.
  const columns = (file?.months ?? []).flatMap((entry, index) => {
    const monthFigures = figures?.months[index]
    return typeof entry?.month === 'string' && monthFigures
      ? [{ month: entry.month, label: monthLabel(entry.month), entry, figures: monthFigures }]
      : []
  })
  const state: SettlementState = file ? settlementState(file) : 'provisional'
  const stateLabel = file?.closedOn
    ? fr.period.settlement.final(formatValue('date', file.closedOn))
    : state === 'estimated'
      ? fr.period.settlement.estimated
      : fr.period.settlement.provisional
  const direction =
    !totals || totals.settlementAmount === undefined
      ? undefined
      : totals.settlementDirection === 'landlordToTenant'
        ? fr.period.settlement.landlordOwes(money(totals.settlementAmount))
        : fr.period.settlement.tenantOwes(money(totals.settlementAmount))
  return {
    columns,
    sections: SECTIONS.filter((section) => section.id !== 'common').map((section) => ({
      id: section.id,
      label: section.label,
      total: totals ? formatTotal(section.total, 'money', totals) : '',
      amounts: columns.map((column) => money(tenantShare(column.figures, section.id))),
    })),
    state,
    stateLabel,
    // True when a figure is understated: the page shows the warning icon next to it.
    provisional: totals?.provisional ?? false,
    totalTenantShares: money(totals?.totalTenantShares),
    advancesReceived: money(totals?.advancesReceived),
    monthAdvances: columns.map((column) => money(column.entry.common.tenantBillAdvance)),
    balance: money(totals?.balance),
    direction: direction ?? fr.period.table.empty,
    nextAdvance: money(totals?.nextAdvance),
    nextAdvanceAverage: fr.period.settlement.nextAdvanceAverage(money(totals?.averageAdvance)),
  }
}
