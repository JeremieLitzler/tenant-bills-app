<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { usePeriod } from '@/composables/usePeriods'
import { periodStatus } from '@/domain/periodState'
import { fr } from '@/i18n/fr'

import ProvisionalWarning from './ProvisionalWarning.vue'
import { formatValue, SECTIONS } from './periodLines'

// The neighbours are the ids around this one in the list sorted by id (docs/grillings/2026-12-03-redesign-homepage).
const props = defineProps<{ id: string; previousId?: string; nextId?: string }>()

// shortcut: one full load per tile; a status without a per-file fetch is planned in #184.
const { file, status, figures, warnings } = usePeriod(() => props.id)
// Without a previous period the tile reads its own file again: a harmless stand-in, already loaded.
const previous = usePeriod(() => props.previousId ?? props.id)

// The status waits for the previous period, so a tile never shows "En cours" and then "Brouillon".
const previousLoading = computed(() => !!props.previousId && previous.status.value === 'loading')

const state = computed(() => {
  if (!file.value || previousLoading.value) return undefined
  const previousFile = props.previousId ? previous.file.value : undefined
  try {
    return periodStatus(file.value, {
      previousOpen: !!previousFile && !previousFile.closedOn,
      nextDrafted: props.nextId !== undefined,
    })
  } catch {
    return undefined
  }
})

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

const balance = computed(() => {
  const t = totals.value
  if (!t || t.settlementAmount === undefined) return fr.periods.balanceUnknown
  return t.settlementDirection === 'landlordToTenant'
    ? fr.period.settlement.landlordOwes(money(t.settlementAmount))
    : fr.period.settlement.tenantOwes(money(t.settlementAmount))
})
</script>

<template>
  <li>
    <RouterLink
      :to="`/periods/${id}`"
      class="bg-card hover:bg-muted flex h-full flex-col gap-3 rounded-lg border p-4"
    >
      <div class="flex items-start justify-between gap-2">
        <h2 class="text-lg font-semibold">{{ id }}</h2>
        <span
          v-if="file && state"
          class="rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap"
          :class="badgeClass[state]"
          data-testid="period-status"
          >{{ fr.periods.status[state] }}</span
        >
        <span v-else-if="status === 'loading' || previousLoading" data-testid="period-status"
          >…</span
        >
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
          <ProvisionalWarning v-if="totals?.provisional" class="mr-1" />
          <b>{{ balance }}</b>
          <span class="text-muted-foreground text-sm">
            ({{ file.closedOn ? fr.periods.balanceFinal : fr.periods.balanceProvisional }})</span
          >
        </p>
      </template>
    </RouterLink>
  </li>
</template>
