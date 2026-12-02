// Reads the period identifiers for the list page: the remote list, remembered as the local copy, or,
// when the remote cannot be read, the last copy. Vue-free; the same fallback rule as `loadPeriodWithCopy`.
import { throwWhenDataLocationIsWrong } from '@/sync/dataLocationCheck'
import { readPeriodIds, savePeriodIds } from '@/sync/periodListCopy'
import {
  listPeriodIds,
  MisconfiguredError,
  NotFoundError,
  UnauthorizedError,
} from '@/sync/periodsApi'

// A 401, a 404 and a misconfigured proxy throw. Any other failure shows the copy; with no copy it throws.
// An empty list (a missing folder reads as one) is first checked for a wrong data repo or branch (#104).
export async function loadPeriodIdsWithCopy(): Promise<{ ids: string[]; fromCopy: boolean }> {
  try {
    const ids = await listPeriodIds()
    if (ids.length === 0) await throwWhenDataLocationIsWrong()
    await savePeriodIds(ids)
    return { ids, fromCopy: false }
  } catch (error) {
    if (
      error instanceof UnauthorizedError ||
      error instanceof NotFoundError ||
      error instanceof MisconfiguredError
    ) {
      throw error
    }
    const ids = await readPeriodIds()
    if (!ids) throw error
    return { ids, fromCopy: true }
  }
}
