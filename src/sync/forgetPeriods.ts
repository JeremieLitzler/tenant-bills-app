// Removes what this device keeps about the pre-v4 `YYYY-YYYY` periods the data repo no longer
// holds: their copy, meter pictures and estimates (the list copy is rewritten by the caller).
// Vue-free. A cache clean-up: a failure is ignored, the next opening of /upgrade does it again.
import { YEAR_SPAN } from '@/domain/periodId'
import { COPY_STORE, ESTIMATE_STORE, PHOTO_STORE, request, withStore } from '@/sync/localDb'

// Keys are `<id>`, `<id>/<meter>` and `<id>|<month>`.
const ID_END = /[/|]/

export async function forgetGonePeriods(remoteIds: readonly string[]): Promise<void> {
  for (const name of [COPY_STORE, PHOTO_STORE, ESTIMATE_STORE]) {
    await withStore(name, async (store) => {
      for (const key of await request(store.getAllKeys())) {
        const id = typeof key === 'string' ? key.split(ID_END)[0]! : ''
        if (YEAR_SPAN.test(id) && !remoteIds.includes(id)) await request(store.delete(key))
      }
    }).catch(() => undefined)
  }
}
