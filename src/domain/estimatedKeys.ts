// The estimated values of a month (docs/period-file.md, "The estimated twelfth month"; GLOSSARY.md).
// A month lists them in `common.estimatedKeys`; a schema v2 month holds only `estimated: true`,
// which reads as every value the initialization estimates. Vue-free.
import { ELECTRICITY_TARIFFS, TARIFFS_BY_MODE } from './electricityTariffs'
import { ELECTRICITY_METERS, WATER_METERS } from './monthConstants'
import type { MonthEntry } from './periodFile'

type EstimatedMonth = Pick<MonthEntry, 'electricity'> & {
  common?: Pick<MonthEntry['common'], 'estimated' | 'estimatedKeys'>
}

export const HEAT_PUMP_KEY = 'heatPumpMaintenance.billedAmount'

const activeRegisters = (month: Pick<MonthEntry, 'electricity'>): readonly string[] =>
  TARIFFS_BY_MODE[month.electricity?.tariffMode === 'hchp' ? 'hchp' : 'base']

// What the initialization estimates in a month: the current indexes of its tariff mode, plus the
// heat pump amount.
export function everyEstimatedKey(month: Pick<MonthEntry, 'electricity'>): string[] {
  return [
    ...WATER_METERS.map((meter) => `waterConsumption.${meter}`),
    ...ELECTRICITY_METERS.flatMap((meter) =>
      activeRegisters(month).map((register) => `electricity.${meter}${register}`),
    ),
    HEAT_PUMP_KEY,
  ]
}

// A present `estimatedKeys` (even empty) wins over a leftover v2 `estimated`.
export function estimatedKeysOf(month: EstimatedMonth): readonly string[] {
  const { estimatedKeys, estimated } = month.common ?? {}
  if (estimatedKeys) return estimatedKeys
  return estimated ? everyEstimatedKey(month) : []
}

// The one predicate closing, the settlement state, the period table and the month notice read.
export const isEstimatedMonth = (month: EstimatedMonth) => estimatedKeysOf(month).length > 0

// The keys left once `keys` are confirmed or replaced.
export const withoutKeys = (month: EstimatedMonth, keys: readonly string[]) =>
  estimatedKeysOf(month).filter((key) => !keys.includes(key))

// The estimated electricity index keys of the tariff the month's mode no longer reads.
export function inactiveTariffKeys(month: MonthEntry): string[] {
  const active = activeRegisters(month)
  return estimatedKeysOf(month).filter((key) => {
    const [section, field] = key.split('.')
    const tariff = ELECTRICITY_TARIFFS.find((t) => field.endsWith(t))
    return section === 'electricity' && !!tariff && !active.includes(tariff)
  })
}
