// The helpers every section's figures share. Vue-free.
import type { CommonInputs } from '@/domain/periodFile'

// An amount whose inputs are missing is `undefined`, shown as "—", never a silent zero.
export type Figure = number | undefined

// Excel's ROUND to cents: half away from zero. The exponent notation avoids 1.005 * 100 = 100.4999.
export function roundCents(value: number): number {
  // Under half a cent the result is 0; this also avoids exponent notation (`5e-14e2` parses as NaN).
  if (Math.abs(value) < 0.005) return 0
  const shiftedCents = Math.round(Number(`${Math.abs(value)}e2`))
  const rounded = Number(`${shiftedCents}e-2`)
  return value < 0 ? -rounded : rounded
}

// The operands, or undefined as soon as one is missing.
export function allDefined(...values: Figure[]): number[] | undefined {
  return values.every((value) => value !== undefined) ? (values as number[]) : undefined
}

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

export function addBill(landlordShare: Figure, tenantShare: Figure): Figure {
  const shares = allDefined(landlordShare, tenantShare)
  return shares && roundCents(shares[0] + shares[1])
}

export interface OccupantRatios {
  landlord: number
  tenant: number
}

// No occupant at all has no ratio: uncomputable rather than a division by zero.
export function occupantRatios(common: CommonInputs): OccupantRatios | undefined {
  const occupants = allDefined(common.landlordOccupants, common.tenantOccupants)
  const total = occupants && occupants[0] + occupants[1]
  return occupants && total
    ? { landlord: occupants[0] / total, tenant: occupants[1] / total }
    : undefined
}
