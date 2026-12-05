import { describe, expect, it } from 'vitest'

import { computePeriodFigures } from '@/domain/periodFigures'
import { fr } from '@/i18n/fr'

import { validPeriodJson } from '@tests/helpers/periodFile'
import { settlementStatement } from './settlementStatement'

const build = (mutate: (json: ReturnType<typeof validPeriodJson>) => void = () => {}) => {
  const json = validPeriodJson()
  mutate(json)
  const file = json as never
  return settlementStatement(file, computePeriodFigures(file))
}

describe('settlementStatement', () => {
  it('has no figures without a file', () => {
    const statement = settlementStatement(undefined, undefined)
    expect(statement.columns).toEqual([])
    expect(statement.state).toBe('provisional')
    expect(statement.balance).toBe(fr.period.table.empty)
    expect(statement.direction).toBe(fr.period.table.empty)
    expect(statement.provisional).toBe(false)
  })

  it('lists one amount per month for each section but the common one', () => {
    const statement = build()
    expect(statement.sections.map((s) => s.id)).not.toContain('common')
    expect(statement.sections.every((s) => s.amounts.length === 12)).toBe(true)
    expect(statement.monthAdvances).toHaveLength(12)
  })

  it('shows the dash for an uncomputable amount and flags the figures as provisional', () => {
    const statement = build()
    expect(statement.sections[0].amounts).toContain(fr.period.table.empty)
    expect(statement.provisional).toBe(true)
  })

  it('names the direction in words and the state label', () => {
    const statement = build((json) => {
      json.months[0].common.tenantBillAdvance = 50
    })
    expect(statement.advancesReceived).not.toBe(fr.period.table.empty)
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
