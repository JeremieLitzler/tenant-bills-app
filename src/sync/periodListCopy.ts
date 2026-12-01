// The last list of period identifiers read from the data repo, in IndexedDB, so the list page still
// opens offline. One record. Vue-free. A cache: a failing write is ignored and a failing read is
// "no copy".
import { LIST_STORE, request, withStore } from '@/sync/localDb'

const KEY = 'list'

export const savePeriodIds = (ids: string[]): Promise<void> =>
  withStore(LIST_STORE, async (store) => void (await request(store.put({ key: KEY, ids })))).catch(
    () => undefined,
  )

export const readPeriodIds = (): Promise<string[] | undefined> =>
  withStore(LIST_STORE, async (store) => {
    const record = await request<{ ids: string[] } | undefined>(store.get(KEY))
    return record?.ids
  }).catch(() => undefined)

// A new period joins the cached list, so it shows offline; nothing is cached before the first load.
export async function addPeriodId(id: string): Promise<void> {
  const ids = await readPeriodIds()
  if (ids && !ids.includes(id)) await savePeriodIds([...ids, id].sort())
}
