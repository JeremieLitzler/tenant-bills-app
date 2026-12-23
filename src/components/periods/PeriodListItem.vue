<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { usePeriod } from '@/composables/usePeriods'
import { periodLabel } from '@/domain/periodId'
import { periodStatus } from '@/domain/periodState'
import { fr } from '@/i18n/fr'

import ProvisionalNote from './ProvisionalNote.vue'
import { formatValue, SECTIONS } from './periodLines'

const props = defineProps<{ id: string }>()

// One full load per tile on purpose: the tile shows the months, warnings and totals, not only the status.
const { file, status, figures, warnings } = usePeriod(() => props.id)

const state = computed(() => (file.value ? periodStatus(file.value) : undefined))

const badgeClass = {
  draft: 'text-muted-foreground',
  ongoing: 'text-theme-info bg-theme-info/10',
  ending: 'text-theme-warning bg-theme-warning/10',
  closed: 'text-theme-success bg-theme-success/10',
}

const money = (value: number) => formatValue('money', value)

const warningCount = computed(
  () =>
    warnings.value.length +
    (figures.value?.months ?? []).reduce((n, m) => n + Object.keys(m.warnings).length, 0),
)

const totals = computed(() => figures.value?.totals)

const sections = computed(() =>
  SECTIONS.filter((section) => section.id !== 'common').map((section) => {
    const value = totals.value && section.total?.(totals.value)
    return {
      id: section.id,
      label: section.label,
      total: value === undefined || value === null ? fr.period.table.empty : money(value),
    }
  }),
)

// The warning icon shows the provisional message under the balance: on keyboard focus, on mouse hover and
// on click or tap. A second click or tap, a click outside, blur or Escape hides it. A mouse click comes after the
// hover and the focus: that click must not close what they opened.
const warningOpen = ref(false)
const focusOpened = ref(false)
const warningButton = ref<HTMLElement>()
watch(
  () => totals.value?.provisional,
  () => (warningOpen.value = false), // a later provisional state must not reopen the message by itself
)
function toggleWarning() {
  if (focusOpened.value) focusOpened.value = false
  else warningOpen.value = !warningOpen.value
}
function openWarning() {
  warningOpen.value = true
  focusOpened.value = true
}
function onWarningHover(event: PointerEvent) {
  if (event.pointerType === 'mouse') openWarning() // a tap fires its own click
}
function closeWarning() {
  warningOpen.value = false
  focusOpened.value = false
}
function onWarningLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse' && document.activeElement !== event.currentTarget)
    closeWarning()
}
const closeOutside = (event: Event) => {
  if (!warningButton.value?.contains(event.target as Node)) warningOpen.value = false
}
onMounted(() => document.addEventListener('click', closeOutside))
onBeforeUnmount(() => document.removeEventListener('click', closeOutside))

const balance = computed(() => {
  const t = totals.value
  if (t?.settlementAmount === undefined) return fr.periods.balanceUnknown
  return t.settlementDirection === 'landlordToTenant'
    ? fr.period.settlement.landlordOwes(money(t.settlementAmount))
    : fr.period.settlement.tenantOwes(money(t.settlementAmount))
})
</script>

<template>
  <li
    class="bg-card hover:bg-muted focus-within:outline-foreground relative flex h-full flex-col gap-3 rounded-lg border p-4 focus-within:outline-2"
  >
    <div class="flex items-start justify-between gap-2">
      <h2 class="text-lg font-semibold">
        <!-- Stretched link: the ::after covers the card; the warning button sits above it (z-10) -->
        <RouterLink :to="`/periods/${id}`" class="after:absolute after:inset-0">{{
          periodLabel(id)
        }}</RouterLink>
      </h2>
      <span
        v-if="file && state"
        class="rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap"
        :class="badgeClass[state]"
        data-testid="period-status"
        >{{ fr.periods.status[state] }}</span
      >
      <span v-else-if="status === 'loading'" data-testid="period-status">…</span>
      <span
        v-else
        class="text-theme-warning flex items-center gap-1 text-sm"
        data-testid="period-status"
      >
        <IconTriangleAlert class="size-4" aria-hidden="true" />
        {{ fr.periods.noStatus }}
      </span>
    </div>
    <template v-if="file && figures">
      <div class="grid grid-cols-12 gap-0.5" aria-hidden="true">
        <i
          v-for="n in 12"
          :key="n"
          class="h-1.5 rounded-sm"
          :class="n <= file.months.length ? 'bg-theme-brand dark:bg-foreground' : 'bg-border'"
        />
      </div>
      <div class="text-muted-foreground flex justify-between gap-2 text-sm">
        <span data-testid="period-months">{{ fr.periods.months(file.months.length) }}</span>
        <span
          v-if="warningCount > 0"
          class="text-theme-warning flex items-center gap-1"
          data-testid="period-warnings"
        >
          <IconTriangleAlert class="size-4" aria-hidden="true" />
          {{ fr.periods.warnings(warningCount) }}
        </span>
      </div>
      <dl class="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
        <template v-for="section in sections" :key="section.id">
          <dt class="text-muted-foreground">{{ section.label }}</dt>
          <dd class="text-right tabular-nums" :data-testid="`period-total-${section.id}`">
            {{ section.total }}
          </dd>
        </template>
      </dl>
      <p class="mt-auto border-t pt-2" data-testid="period-balance">
        <button
          v-if="totals?.provisional"
          ref="warningButton"
          type="button"
          class="text-theme-warning focus-visible:outline-foreground relative z-10 -m-1.5 mr-0 inline-flex rounded-md p-1.5 align-middle focus-visible:outline-2 focus-visible:outline-offset-2"
          :aria-label="fr.period.settlement.provisionalWarning"
          :aria-expanded="warningOpen"
          data-testid="provisional-warning"
          @focus="openWarning"
          @pointerenter="onWarningHover"
          @pointerleave="onWarningLeave"
          @blur="closeWarning"
          @click.stop="toggleWarning"
          @keydown.esc="warningOpen = false"
        >
          <IconTriangleAlert class="size-5" aria-hidden="true" />
        </button>
        <b>{{ balance }}</b>
        <span class="text-muted-foreground text-sm">
          ({{ file.closedOn ? fr.periods.balanceFinal : fr.periods.balanceProvisional }})</span
        >
      </p>
      <ProvisionalNote
        v-if="totals?.provisional && warningOpen"
        :icon="false"
        class="-mt-2 text-sm"
        data-testid="provisional-message"
      />
    </template>
  </li>
</template>
