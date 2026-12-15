// The schema upgrade steps, one per version, run in order (ADR 0013). Vue-free.
import { everyEstimatedKey, HEAT_PUMP_KEY } from './estimatedKeys'
import type { PeriodFile } from './periodFile'
import type { PeriodFileProblem } from './validatePeriodFile'

// What the /upgrade page does with a loaded period: `upgrade` for an open schema v2 file whose only
// problem is its version, `blocked` when it breaks another rule too (the upgrade would not make it
// writable), undefined for any other file.
export function upgradeStatus(
  file: Pick<PeriodFile, 'schemaVersion' | 'closedOn'>,
  problems: readonly PeriodFileProblem[],
): 'upgrade' | 'blocked' | undefined {
  if (
    file.schemaVersion !== 2 ||
    file.closedOn ||
    !problems.some((p) => p.code === 'schema-version')
  )
    return undefined
  return problems.length === 1 ? 'upgrade' : 'blocked'
}

// The current indexes this device kept when each estimated month was initialized, by month, then by
// `<section>.<field>` (the IndexedDB `estimates` store). A month without an entry has no copy.
export type EstimateCopies = Record<string, Record<string, number> | undefined>

// Applies the v2 > v3 step in place: `schemaVersion` becomes 3, and an estimated month (`estimated:
// true`) gets `estimatedKeys` and loses `estimated`. With a copy, the keys are the indexes still
// equal to it plus the heat pump amount; without one, every value the initialization estimates.
export function upgradeFromV2ToV3(file: PeriodFile, copies: EstimateCopies = {}): void {
  file.schemaVersion = 3
  for (const month of file.months) {
    if (!month.common.estimated) continue
    const copy = copies[month.month]
    month.common.estimatedKeys = copy
      ? [
          ...Object.keys(copy).filter((key) => {
            const [section, field] = key.split('.')
            return (
              (month as unknown as Record<string, Record<string, unknown> | undefined>)[section]?.[
                field
              ] === copy[key]
            )
          }),
          HEAT_PUMP_KEY,
        ]
      : everyEstimatedKey(month)
    delete month.common.estimated
  }
}
