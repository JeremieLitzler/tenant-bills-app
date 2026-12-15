// The meter pictures of a period for the print route (ADR 0014): uploaded to the data repo at
// once, so they need a connection; the ones already uploaded print offline from this device's copy.
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { expireOnUnauthorized } from '@/composables/expireOnUnauthorized'
import { METERS, type Meter } from '@/domain/meters'
import { loadMeterPhotos, saveMeterPhoto } from '@/sync/meterPhotos'

export function useMeterPhotos(periodId: () => string) {
  const urls = ref<Partial<Record<Meter, string>>>({})
  const shownMeters = computed(() => METERS.filter((meter) => urls.value[meter]))
  const error = ref<Meter>()

  function show(meter: Meter, blob: Blob) {
    const previous = urls.value[meter]
    if (previous) URL.revokeObjectURL(previous)
    urls.value = { ...urls.value, [meter]: URL.createObjectURL(blob) }
  }
  watch(
    periodId,
    async (id) => {
      const photos = await loadMeterPhotos(id)
      for (const meter of METERS) if (photos[meter]) show(meter, photos[meter])
    },
    { immediate: true },
  )
  onBeforeUnmount(() => Object.values(urls.value).forEach((url) => URL.revokeObjectURL(url)))

  async function upload(meter: Meter, event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    error.value = undefined
    if (!file) return
    try {
      show(meter, await saveMeterPhoto(periodId(), meter, file))
    } catch (failure) {
      expireOnUnauthorized(failure)
      error.value = meter
    }
    input.value = ''
  }

  return { urls, shownMeters, error, upload }
}
