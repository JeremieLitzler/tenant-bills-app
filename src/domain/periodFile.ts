// The period file as stored in the data repo (docs/period-file.md, ADR 0010). Inputs only: every
// delta, share, bill and balance is computed. Vue-free.

export interface CommonInputs {
  startDate?: string
  endDate?: string
  // Schema v2 only: read as every value the initialization estimates (see `estimatedKeysOf`).
  estimated?: boolean
  // The `<section>.<field>` keys of the values still estimated, such as `waterConsumption.mainMeter`.
  estimatedKeys?: readonly string[]
  landlordOccupants?: number
  tenantOccupants?: number
  tenantBillAdvance: number
}

export interface WaterConsumptionInputs {
  mainMeter?: number
  studioUnsoftenedMeter?: number
  studioSoftenedMeter?: number
  mainMeterPrevious?: number
  studioUnsoftenedMeterPrevious?: number
  studioSoftenedMeterPrevious?: number
  pricePerM3?: number
  resourceWithdrawalFee?: number
  drinkingWaterFee?: number
  networkPerformanceFee?: number
  subscription?: number
  vat?: number
}

export interface WaterTreatmentInputs {
  monthlySubscriptionDistributor?: number
  monthlySubscriptionCommunity?: number
  collectionConsumptionDistributor?: number
  collectionConsumptionCommunity?: number
  sanitationPerformance?: number
  vat?: number
}

export interface WaterSoftenerInputs {
  description?: string
  quantity?: number
  unitPrice?: number
}

export const TARIFF_MODES = ['base', 'hchp'] as const
export const SUBSCRIPTION_UNITS = ['day', 'month'] as const

export interface ElectricityInputs {
  tariffMode?: (typeof TARIFF_MODES)[number]
  subscriptionUnit?: (typeof SUBSCRIPTION_UNITS)[number]
  mainBase?: number
  mainHc?: number
  mainHp?: number
  studioBase?: number
  studioHc?: number
  studioHp?: number
  mainBasePrevious?: number
  mainHcPrevious?: number
  mainHpPrevious?: number
  studioBasePrevious?: number
  studioHcPrevious?: number
  studioHpPrevious?: number
  excisePerKwh?: number
  kwhPriceBase?: number
  kwhPriceHc?: number
  kwhPriceHp?: number
  subscriptionPerUnit?: number
  ctaTax?: number
  vat?: number
}

export interface InternetInputs {
  billedAmount?: number
}

export interface HeatPumpMaintenanceInputs {
  billedAmount?: number
}

export interface SectionInputs {
  common: CommonInputs
  waterConsumption: WaterConsumptionInputs
  waterTreatment: WaterTreatmentInputs
  waterSoftener: WaterSoftenerInputs
  electricity: ElectricityInputs
  internet: InternetInputs
  heatPumpMaintenance: HeatPumpMaintenanceInputs
}

export type SectionName = keyof SectionInputs

export type MonthEntry = { month: string } & SectionInputs

export interface PeriodFile {
  schemaVersion: number
  periodName: string
  // From schema v4: the id of the studio's previous period, absent on the first one.
  previousPeriodId?: string
  tenantName?: string
  landlordName?: string
  monthlyTenantBillAdvance: number
  heatPumpInvoiceEstimate?: number
  closedOn?: string
  months: MonthEntry[]
}

// What the functions that only read a period take, so the read-only `file` of `usePeriod` fits
// (the months array is the only part TypeScript refuses to pass as mutable).
export type ReadonlyPeriodFile = Omit<PeriodFile, 'months'> & {
  readonly months: readonly MonthEntry[]
}

// The first month's start date is part of the period's name, and the file is never renamed (ADR 0015).
export const isLockedCell = (file: ReadonlyPeriodFile, month: string | null, field: string) =>
  field === 'common.startDate' && month === file.months[0]?.month

// "inherited": copied into the next month when it is initialized (ADR 0007). "not-inherited": starts
// empty. A `...Previous` key is "not-inherited" here, but initialization sets it to the previous
// month's current index.
export type Inheritance = 'inherited' | 'not-inherited'

type Catalogue = { [S in SectionName]: Record<keyof SectionInputs[S], Inheritance> }

export const FIELD_CATALOGUE: Catalogue = {
  common: {
    startDate: 'not-inherited',
    endDate: 'not-inherited',
    landlordOccupants: 'inherited',
    tenantOccupants: 'inherited',
    tenantBillAdvance: 'not-inherited',
    estimated: 'not-inherited',
    estimatedKeys: 'not-inherited',
  },
  waterConsumption: {
    mainMeter: 'not-inherited',
    studioUnsoftenedMeter: 'not-inherited',
    studioSoftenedMeter: 'not-inherited',
    mainMeterPrevious: 'not-inherited',
    studioUnsoftenedMeterPrevious: 'not-inherited',
    studioSoftenedMeterPrevious: 'not-inherited',
    pricePerM3: 'inherited',
    resourceWithdrawalFee: 'inherited',
    drinkingWaterFee: 'inherited',
    networkPerformanceFee: 'inherited',
    subscription: 'inherited',
    vat: 'inherited',
  },
  waterTreatment: {
    monthlySubscriptionDistributor: 'inherited',
    monthlySubscriptionCommunity: 'inherited',
    collectionConsumptionDistributor: 'inherited',
    collectionConsumptionCommunity: 'inherited',
    sanitationPerformance: 'inherited',
    vat: 'inherited',
  },
  waterSoftener: {
    description: 'not-inherited',
    quantity: 'not-inherited',
    unitPrice: 'not-inherited',
  },
  electricity: {
    tariffMode: 'inherited',
    subscriptionUnit: 'inherited',
    mainBase: 'not-inherited',
    mainHc: 'not-inherited',
    mainHp: 'not-inherited',
    studioBase: 'not-inherited',
    studioHc: 'not-inherited',
    studioHp: 'not-inherited',
    mainBasePrevious: 'not-inherited',
    mainHcPrevious: 'not-inherited',
    mainHpPrevious: 'not-inherited',
    studioBasePrevious: 'not-inherited',
    studioHcPrevious: 'not-inherited',
    studioHpPrevious: 'not-inherited',
    excisePerKwh: 'inherited',
    kwhPriceBase: 'inherited',
    kwhPriceHc: 'inherited',
    kwhPriceHp: 'inherited',
    subscriptionPerUnit: 'inherited',
    ctaTax: 'inherited',
    vat: 'inherited',
  },
  internet: { billedAmount: 'inherited' },
  heatPumpMaintenance: { billedAmount: 'not-inherited' },
}

// A `...Previous` key takes the value of its current key at initialization, so the two must have
// the same type. This fails `vue-tsc` if a meter pair ever drifts apart.
type PairsAgree<S> = {
  [K in keyof S & `${string}Previous`]: K extends `${infer C}Previous`
    ? C extends keyof S
      ? [S[K]] extends [S[C]]
        ? [S[C]] extends [S[K]]
          ? true
          : false
        : false
      : true
    : true
}[keyof S & `${string}Previous`]
type MustBeTrue<T extends true> = T
export type MeterPairsAgree = [
  MustBeTrue<PairsAgree<WaterConsumptionInputs>>,
  MustBeTrue<PairsAgree<ElectricityInputs>>,
]
