import { describe, expect, it } from 'vitest'

import { computePeriodFigures } from '@/domain/periodFigures'
import { fr } from '@/i18n/fr'

import { validPeriodJson } from '@tests/helpers/periodFile'
import { settlementStatementFigures } from './settlementStatementFigures'

const EMPTY = fr.period.table.empty

type Json = ReturnType<typeof validPeriodJson>

const build = (mutate: (json: Json) => void = () => {}) => {
  const json = validPeriodJson()
  mutate(json)
  const file = json as never
  return settlementStatementFigures(file, computePeriodFigures(file))
}

// The heat pump bill is the only share a month with no other input can compute.
const withHeatPump = (json: Json) => {
  for (const month of json.months)
    (month.heatPumpMaintenance as { billedAmount?: number }).billedAmount = 10
}

describe('settlementStatementFigures', () => {
  it('has no figures without a file', () => {
    const statement = settlementStatementFigures(undefined, undefined)
    expect(statement.columns).toEqual([])
    expect(statement.state).toBe('provisional')
    expect(statement.balance).toBe(EMPTY)
    expect(statement.direction).toBe(EMPTY)
    expect(statement.provisional).toBe(false)
  })

  it('lists one amount per month for each section but the common one', () => {
    const statement = build()
    expect(statement.sections.map((s) => s.id)).not.toContain('common')
    expect(statement.sections.every((s) => s.amounts.length === 12)).toBe(true)
    expect(statement.monthAdvances).toHaveLength(12)
    expect(statement.columns[0]).toEqual({ month: '2026-09', label: expect.any(String) })
  })

  it('shows the dash for each uncomputable monthly amount and flags the figures as provisional', () => {
    const statement = build()
    expect(statement.provisional).toBe(true)
    const internet = statement.sections.find((s) => s.id === 'internet')
    expect(internet?.amounts).toEqual(Array(12).fill(EMPTY))
  })

  it('counts an uncomputable share as 0 in the totals, so they are never a dash', () => {
    const statement = build()
    expect(statement.sections.find((s) => s.id === 'internet')?.total).not.toBe(EMPTY)
    expect(statement.direction).not.toBe(EMPTY)
    expect(statement.totalTenantShares).not.toBe(EMPTY)
    expect(statement.balance).not.toBe(EMPTY)
    expect(statement.nextAdvance).not.toBe(EMPTY)
  })

  it('charges the whole heat pump maintenance bill to the tenant', () => {
    const statement = build(withHeatPump)
    const heatPump = statement.sections.find((s) => s.id === 'heatPumpMaintenance')
    expect(heatPump?.amounts).toEqual(Array(12).fill(heatPump?.amounts[0]))
    expect(heatPump?.amounts[0]).not.toBe(EMPTY)
    expect(heatPump?.total).not.toBe(EMPTY)
  })

  it('names the direction in words and the state label', () => {
    const statement = build((json) => {
      json.months[0].common.tenantBillAdvance = 50
    })
    expect(statement.advancesReceived).not.toBe(EMPTY)
    expect(statement.monthAdvances[0]).not.toBe(EMPTY)
    expect(statement.direction).toContain(statement.balance)
    expect(statement.stateLabel).toBe(fr.period.settlement.provisional)
  })

  it('labels a closed period with its closing date', () => {
    const statement = build((json) => {
      Object.assign(json, { closedOn: '2027-09-10' })
    })
    expect(statement.state).toBe('final')
    expect(statement.stateLabel).toBe(fr.period.settlement.final('10/09/2027'))
  })

  it('drops a month entry without a name', () => {
    const statement = build((json) => {
      ;(json.months[3] as { month: unknown }).month = undefined
    })
    expect(statement.columns).toHaveLength(11)
  })
})
