<script setup lang="ts">
// The Settlement statement (Bilan de consommation et charges) as a letter. The browser prints it
// (window.print()): paper size, margins, header and footer are the user's print dialog settings.
// Printing hides everything but the letter (`print:hidden`). Figures come from the same module as
// the settlement page, so the two never disagree.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import NotFound from '@/components/NotFound.vue'
import { Button } from '@/components/ui/button'
import { expireOnUnauthorized } from '@/composables/expireOnUnauthorized'
import { usePeriod } from '@/composables/usePeriods'
import { useOnline } from '@/composables/useOnline'
import { METERS, type Meter } from '@/domain/meters'
import { fr } from '@/i18n/fr'
import { loadMeterPhotos, saveMeterPhoto } from '@/sync/meterPhotos'

import { formatValue } from './periodLines'
import { settlementStatementFigures } from './settlementStatementFigures'

const props = defineProps<{ periodId: string }>()
const period = usePeriod(() => props.periodId)
const statement = computed(() =>
  settlementStatementFigures(period.file.value, period.figures.value),
)
// Red text while the period is not closed (text, so it prints without the background graphics).
const watermark = computed(() =>
  statement.value.state === 'final'
    ? undefined
    : statement.value.state === 'estimated'
      ? fr.period.print.watermarkEstimated
      : fr.period.print.watermarkProvisional,
)
const name = computed(() => period.file.value?.periodName)

// The first month's start and the last month's end; a period not yet filled in has none.
const dates = computed(() => {
  const months = period.file.value?.months ?? []
  const date = (value: unknown) => (typeof value === 'string' ? formatValue('date', value) : '')
  const from = date(months[0]?.common?.startDate)
  const to = date(months.at(-1)?.common?.endDate)
  return { from, to, complete: !!from && !!to }
})

const print = () => window.print()

// Memory only: asked again on each generation, never saved (period file, queue, repository).
const paymentMethod = ref('')
const signature = ref<string>()
const signatureError = ref(false)
let reader: FileReader | undefined
function loadSignature(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  reader?.abort() // a later pick wins: the previous read must not land after it
  signatureError.value = false
  signature.value = undefined
  if (!file) return
  if (!file.type.startsWith('image/')) {
    signatureError.value = true
    input.value = ''
    return
  }
  const current = (reader = new FileReader())
  current.onload = () => {
    if (reader === current) signature.value = current.result as string
  }
  current.onerror = () => (signatureError.value = true)
  current.readAsDataURL(file)
}

// Meter pictures (ADR 0014): uploaded to the data repo at once, so they need a connection; the
// ones already uploaded print offline from this device's copy.
const { online } = useOnline()
const photoUrls = ref<Partial<Record<Meter, string>>>({})
const shownMeters = computed(() => METERS.filter((meter) => photoUrls.value[meter]))
const photoError = ref<Meter>()
function showPhoto(meter: Meter, blob: Blob) {
  const previous = photoUrls.value[meter]
  if (previous) URL.revokeObjectURL(previous)
  photoUrls.value = { ...photoUrls.value, [meter]: URL.createObjectURL(blob) }
}
watch(
  () => props.periodId,
  async (id) => {
    const photos = await loadMeterPhotos(id)
    for (const meter of METERS) if (photos[meter]) showPhoto(meter, photos[meter])
  },
  { immediate: true },
)
async function uploadPhoto(meter: Meter, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  photoError.value = undefined
  if (!file) return
  try {
    showPhoto(meter, await saveMeterPhoto(props.periodId, meter, file))
  } catch (error) {
    expireOnUnauthorized(error)
    photoError.value = meter
  }
  input.value = ''
}
onBeforeUnmount(() => Object.values(photoUrls.value).forEach((url) => URL.revokeObjectURL(url)))

// The saved PDF takes the document title as its default name.
const previousTitle = document.title
watch(
  name,
  (value) => {
    if (value) document.title = fr.period.print.documentTitle(value)
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  document.title = previousTitle
})
</script>

<template>
  <p v-if="period.status.value === 'loading'" data-testid="period-loading">
    {{ fr.period.loading }}
  </p>
  <NotFound
    v-else-if="period.status.value === 'not-found'"
    :message="fr.period.notFound(periodId)"
    back-to="/"
    :back-label="fr.notFound.backToPeriods"
  />
  <div v-else-if="period.status.value === 'error' || period.status.value === 'misconfigured'">
    <Button data-testid="period-retry" @click="period.retry()">{{ fr.period.retry }}</Button>
  </div>
  <div v-else class="flex flex-col gap-4" data-testid="settlement-print">
    <div
      class="mx-auto flex w-full max-w-[210mm] flex-wrap items-center gap-4 print:hidden"
      data-testid="print-controls"
    >
      <Button :as="RouterLink" :to="`/periods/${periodId}/settlement`" data-testid="print-back"
        ><span aria-hidden="true">&lt;</span> {{ fr.period.print.back }}</Button
      >
      <Button type="button" data-testid="print-button" @click="print">{{
        fr.period.print.button
      }}</Button>
    </div>
    <div
      class="mx-auto flex w-full max-w-[210mm] flex-wrap gap-4 print:hidden"
      data-testid="print-inputs"
    >
      <label class="flex flex-col gap-1">
        {{ fr.period.print.paymentMethod }}
        <input
          v-model="paymentMethod"
          type="text"
          class="bg-background rounded border px-2 py-1"
          data-testid="payment-method-input"
        />
      </label>
      <label class="flex flex-col gap-1">
        {{ fr.period.print.signatureFile }}
        <input type="file" accept="image/*" data-testid="signature-input" @change="loadSignature" />
      </label>
      <label v-for="meter in METERS" :key="meter" class="flex flex-col gap-1">
        {{ fr.period.print.meterInput[meter] }}
        <input
          type="file"
          accept="image/*"
          :disabled="!online"
          :data-testid="`photo-input-${meter}`"
          @change="uploadPhoto(meter, $event)"
        />
      </label>
    </div>
    <p
      v-if="!online"
      role="status"
      class="text-theme-warning mx-auto w-full max-w-[210mm] print:hidden"
      data-testid="photos-offline"
    >
      {{ fr.period.print.photosOffline }}
    </p>
    <p
      v-if="photoError"
      role="alert"
      class="text-theme-warning mx-auto w-full max-w-[210mm] print:hidden"
      data-testid="photo-error"
    >
      {{ fr.period.print.photoError(fr.period.print.meterLabel[photoError]) }}
    </p>
    <p
      v-if="signatureError"
      role="alert"
      class="text-theme-warning mx-auto w-full max-w-[210mm] print:hidden"
      data-testid="signature-error"
    >
      {{ fr.period.print.signatureError }}
    </p>
    <div
      v-if="!period.file.value?.landlordName"
      role="status"
      data-testid="landlord-missing"
      class="border-theme-warning bg-theme-warning/10 text-foreground mx-auto flex w-full max-w-[210mm] items-start gap-3 rounded-lg border p-3 print:hidden"
    >
      <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>
        {{ fr.period.print.landlordMissing }}
        <RouterLink
          :to="`/periods/${periodId}`"
          class="underline"
          data-testid="landlord-missing-link"
          >{{ fr.period.print.landlordMissingLink }}</RouterLink
        >
      </p>
    </div>
    <p
      v-if="!dates.complete"
      role="status"
      class="text-theme-warning mx-auto w-full max-w-[210mm] print:hidden"
      data-testid="dates-missing"
    >
      {{ fr.period.print.datesMissing }}
    </p>
    <div
      v-if="period.isReadOnly.value"
      role="status"
      data-testid="period-read-only"
      class="border-theme-warning bg-theme-warning/10 text-foreground mx-auto flex w-full max-w-[210mm] items-start gap-3 rounded-lg border p-3 print:hidden"
    >
      <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>{{ fr.period.readOnlyNotice }}</p>
    </div>
    <!-- Fixed, so it repeats on every printed page; over the content, never clickable. -->
    <div
      v-if="watermark"
      class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
      aria-hidden="true"
      data-testid="watermark"
    >
      <span
        class="text-theme-error -rotate-30 text-[min(18vw,36mm)] font-bold tracking-wider whitespace-nowrap opacity-15"
        >{{ watermark }}</span
      >
    </div>
    <article
      class="bg-card mx-auto flex w-full max-w-[210mm] flex-col gap-4 rounded-lg border p-[15mm] print:max-w-none print:gap-3 print:rounded-none print:border-0 print:p-0"
      data-testid="letter"
    >
      <h1
        class="mx-auto max-w-xl py-8 text-center text-2xl font-semibold"
        data-testid="letter-title"
      >
        {{ fr.period.print.title }} {{ name }} ({{ statement.stateLabel }})
      </h1>
      <p v-if="dates.complete" data-testid="letter-dates">
        <strong>{{ fr.period.print.from }} :</strong> {{ dates.from }}
        <strong>{{ fr.period.print.to }} :</strong> {{ dates.to }}
      </p>
      <p data-testid="letter-tenant">
        <strong>{{ fr.period.print.tenant }} :</strong> {{ period.file.value?.tenantName }}
      </p>
      <p class="text-muted-foreground text-sm">{{ fr.period.print.details }}</p>
      <table class="w-full border-collapse">
        <tbody>
          <tr
            v-for="section in statement.sections"
            :key="section.id"
            class="border-b"
            :data-testid="`settlement-${section.id}`"
          >
            <th scope="row" class="py-1.5 text-left font-normal">{{ section.label }}</th>
            <td
              class="py-1.5 text-right whitespace-nowrap tabular-nums"
              data-testid="section-total"
            >
              {{ section.total }}
            </td>
          </tr>
          <tr class="bg-muted border-b font-semibold">
            <th scope="row" class="py-1.5 text-left">
              {{ fr.period.settlement.totalTenantShares }}
            </th>
            <td class="py-1.5 text-right tabular-nums" data-testid="total-tenant-shares">
              {{ statement.totalTenantShares }}
            </td>
          </tr>
          <tr class="border-b">
            <th scope="row" class="py-1.5 text-left font-normal">
              {{ fr.period.settlement.advancesReceived }}
            </th>
            <td class="py-1.5 text-right tabular-nums" data-testid="advances-received">
              {{ statement.advancesReceived }}
            </td>
          </tr>
          <tr class="border-t-2 border-current text-lg font-semibold">
            <th scope="row" class="py-1.5 text-left">{{ fr.period.settlement.balance }}</th>
            <td class="py-1.5 text-right tabular-nums" data-testid="balance">
              {{ statement.balance }}
            </td>
          </tr>
        </tbody>
      </table>
      <p class="font-semibold" data-testid="settlement-direction">{{ statement.direction }}</p>
      <p v-if="paymentMethod.trim()" data-testid="letter-payment">
        <strong>{{ fr.period.print.paid }} :</strong> {{ paymentMethod.trim() }}
      </p>
      <p
        v-if="statement.provisional"
        class="text-theme-warning text-sm"
        data-testid="letter-provisional"
      >
        {{ fr.period.settlement.provisionalWarning }}
      </p>
      <p data-testid="next-advance">
        {{ fr.period.settlement.nextAdvance }} :
        <strong>{{ statement.nextAdvance }}</strong>
        <span class="text-muted-foreground text-sm"> ({{ statement.nextAdvanceAverage }})</span>
      </p>
      <p class="mt-4" data-testid="letter-place">{{ fr.period.print.placeAndDate }}</p>
      <div class="grid grid-cols-2 rounded border">
        <div class="min-h-[32mm] p-2" data-testid="signature-landlord">
          <strong>{{ fr.period.print.landlordSignature }} :</strong>
          {{ period.file.value?.landlordName }}
          <img
            v-if="signature"
            :src="signature"
            :alt="fr.period.print.signatureAlt"
            class="mt-1 max-h-[24mm] max-w-full"
            data-testid="signature-image"
          />
        </div>
        <div class="min-h-[32mm] border-l p-2" data-testid="signature-tenant">
          <strong>{{ fr.period.print.tenantSignature }} :</strong>
          {{ period.file.value?.tenantName }}
        </div>
      </div>
      <!-- Page 2 of the letter; none without a picture. -->
      <section v-if="shownMeters.length" class="break-before-page" data-testid="letter-photos">
        <h2 class="mb-3 text-lg font-semibold">{{ fr.period.print.photosTitle }}</h2>
        <figure
          v-for="meter in shownMeters"
          :key="meter"
          class="mb-3"
          :data-testid="`photo-${meter}`"
        >
          <figcaption class="font-semibold">{{ fr.period.print.meterLabel[meter] }}</figcaption>
          <img
            :src="photoUrls[meter]"
            :alt="fr.period.print.meterPhotoAlt(fr.period.print.meterLabel[meter])"
            class="max-h-[75mm] max-w-full object-contain"
          />
        </figure>
      </section>
    </article>
  </div>
</template>
