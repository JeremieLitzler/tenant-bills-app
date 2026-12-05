// The settlement figures as text, shared by the settlement page and the print route so the two
// can never disagree. Pure: the views only lay them out.
import type { Figure } from '@/domain/figures/figureMath'
import type { MonthFigures, PeriodFigures } from '@/domain/periodFigures'
import type { ReadonlyPeriodFile } from '@/domain/periodFile'
import { settlementState, type SettlementState } from '@/domain/periodState'
import { fr } from '@/i18n/fr'

import { formatTotal, formatValue, monthLabel, SECTIONS } from './periodLines'

const moneyOrEmpty = (value: Figure) =>
  value === undefined ? fr.period.table.empty : formatValue('money', value)

// The tenant pays the whole heat pump maintenance bill.
const tenantShare = (month: MonthFigures, section: string) =>
  section === 'heatPumpMaintenance'
    ? month.heatPumpMaintenance.bill
    : (month[section as 'internet'] as { tenantShare: Figure }).tenantShare

export interface SettlementStatementFigures {
  columns: { month: string; label: string }[]
  sections: { id: string; label: string; total: string; amounts: string[] }[]
  state: SettlementState
  stateLabel: string
  // True when a figure is understated: the page shows the warning icon next to it.
  provisional: boolean
  totalTenantShares: string
  advancesReceived: string
  monthAdvances: string[]
  balance: string
  direction: string
  nextAdvance: string
  nextAdvanceAverage: string
}

function stateLabelOf(file: ReadonlyPeriodFile | undefined, state: SettlementState): string {
  if (file?.closedOn) return fr.period.settlement.final(formatValue('date', file.closedOn))
  return state === 'estimated' ? fr.period.settlement.estimated : fr.period.settlement.provisional
}

function directionOf(totals: PeriodFigures['totals'] | undefined): string {
  if (!totals || totals.settlementAmount === undefined) return fr.period.table.empty
  const amount = moneyOrEmpty(totals.settlementAmount)
  return totals.settlementDirection === 'landlordToTenant'
    ? fr.period.settlement.landlordOwes(amount)
    : fr.period.settlement.tenantOwes(amount)
}

export function settlementStatementFigures(
  file: ReadonlyPeriodFile | undefined,
  figures: PeriodFigures | undefined,
): SettlementStatementFigures {
  const totals = figures?.totals
  // A read-only file can hold malformed entries: keep only the months that have a name.
  const months = (file?.months ?? []).flatMap((entry, index) => {
    const monthFigures = figures?.months[index]
    return typeof entry?.month === 'string' && monthFigures
      ? [{ month: entry.month, entry, figures: monthFigures }]
      : []
  })
  const state: SettlementState = file ? settlementState(file) : 'provisional'
  return {
    columns: months.map(({ month }) => ({ month, label: monthLabel(month) })),
    sections: SECTIONS.filter((section) => section.id !== 'common').map((section) => ({
      id: section.id,
      label: section.label,
      total: totals ? formatTotal(section.total, 'money', totals) : '',
      amounts: months.map((m) => moneyOrEmpty(tenantShare(m.figures, section.id))),
    })),
    state,
    stateLabel: stateLabelOf(file, state),
    provisional: totals?.provisional ?? false,
    totalTenantShares: moneyOrEmpty(totals?.totalTenantShares),
    advancesReceived: moneyOrEmpty(totals?.advancesReceived),
    monthAdvances: months.map((m) => moneyOrEmpty(m.entry.common.tenantBillAdvance)),
    balance: moneyOrEmpty(totals?.balance),
    direction: directionOf(totals),
    nextAdvance: moneyOrEmpty(totals?.nextAdvance),
    nextAdvanceAverage: fr.period.settlement.nextAdvanceAverage(
      moneyOrEmpty(totals?.averageAdvance),
    ),
  }
}
