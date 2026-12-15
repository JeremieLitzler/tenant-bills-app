// The meter pictures of a period: resized in the browser, saved to the data repo, and kept in
// IndexedDB so the letter still prints them offline (ADR 0014). Vue-free. The cache is a cache:
// a failing write is ignored and a failing read is "no picture".
import { attachmentCommitMessage, METERS, type Meter } from '@/domain/meters'
import { resizeToJpeg } from '@/lib/resizeImage'
import { getAttachment, putAttachment } from '@/sync/attachmentsApi'
import { PHOTO_STORE, request, withStore } from '@/sync/localDb'

export type MeterPhotos = Partial<Record<Meter, Blob>>

const cacheKey = (period: string, meter: Meter) => `${period}/${meter}`
const savePhotoCopy = (period: string, meter: Meter, blob: Blob) =>
  withStore(
    PHOTO_STORE,
    async (store) => void (await request(store.put({ key: cacheKey(period, meter), blob }))),
  ).catch(() => undefined)
const readPhotoCopy = (period: string, meter: Meter) =>
  withStore(PHOTO_STORE, (store) =>
    request<{ blob: Blob } | undefined>(store.get(cacheKey(period, meter))),
  )
    .then((entry) => entry?.blob)
    .catch(() => undefined)

// Resizes `file`, saves it and caches it. Throws when the upload fails (offline included).
export async function saveMeterPhoto(period: string, meter: Meter, file: File): Promise<Blob> {
  const blob = await resizeToJpeg(file)
  await putAttachment(period, meter, blob, attachmentCommitMessage(period, meter))
  await savePhotoCopy(period, meter, blob)
  return blob
}

// The saved pictures: from the data repo, else (offline, error) from this device's copy.
export async function loadMeterPhotos(period: string): Promise<MeterPhotos> {
  const photos: MeterPhotos = {}
  await Promise.all(
    METERS.map(async (meter) => {
      const blob = await getAttachment(period, meter).then(
        (remote) => {
          if (remote) void savePhotoCopy(period, meter, remote)
          return remote
        },
        () => readPhotoCopy(period, meter),
      )
      if (blob) photos[meter] = blob
    }),
  )
  return photos
}
