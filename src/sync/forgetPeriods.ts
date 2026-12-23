// Removes what this device keeps about the pre-v4 `YYYY-YYYY` periods the data repo no longer
// holds: their copy, meter pictures and estimates (the list copy is rewritten by the caller).
// Vue-free. A cache clean-up: a failure is ignored, the next opening of /upgrade does it again.
import { COPY_STORE, ESTIMATE_STORE, PHOTO_STORE, request, withStore } from '@/sync/localDb'

// Keys are `<id>`, `<id>/<meter>` and `<id>|<month>`.
const OLD_KEY = /^\d{4}-\d{4}(?=$|[/|])/

export async function forgetGonePeriods(remoteIds: readonly string[]): Promise<void> {
  for (const name of [COPY_STORE, PHOTO_STORE, ESTIMATE_STORE]) {
    await withStore(name, async (store) => {
      for (const key of await request(store.getAllKeys())) {
        const id = OLD_KEY.exec(String(key))?.[0]
        if (id && !remoteIds.includes(id)) await request(store.delete(key))
      }
    }).catch(() => undefined)
  }
}
