<script setup lang="ts">
// "Saisie du mois" (F6): the month's inputs as native fields that save on blur, then its computed
// figures read-only. Like the table, it only reads the period; every edit goes through `setCell`.
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import IconChevronDown from '@/components/icons/IconChevronDown.vue'
import IconCircleCheck from '@/components/icons/IconCircleCheck.vue'
import IconHourglass from '@/components/icons/IconHourglass.vue'
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import NotFound from '@/components/NotFound.vue'

import { Button } from '@/components/ui/button'
import { useOpenSections } from '@/composables/useOpenSections'
import { applyOffer, type Offer } from '@/domain/applyOffer'
import { estimatedKeysOf, isEstimatedMonth } from '@/domain/estimatedKeys'
import { monthCompleteness } from '@/domain/monthCompleteness'
import { usePeriod } from '@/composables/usePeriods'
import { isLockedCell, type SectionName } from '@/domain/periodFile'
import { SCHEMA_VERSION_2 } from '@/domain/validatePeriodFile'
import { fr } from '@/i18n/fr'

import ApplyDialog from './ApplyDialog.vue'
import ClosedNotice from './ClosedNotice.vue'
import {
  fieldText,
  formatValue,
  inputMode,
  isEditableLine,
  isInactiveTariffLine,
  LINES,
  parseField,
  type PeriodLine,
  SECTIONS,
} from './periodLines'

// `field`: the id of the line to focus on arrival (the table's Enter and double click).
const props = defineProps<{ periodId: string; month: string; field?: string }>()
const router = useRouter()
const { file, figures, isReadOnly, setCell, removeEstimatedKeys, clearStaleEstimates } = usePeriod(
  () => props.periodId,
)

const index = computed(
  () => file.value?.months.findIndex((entry) => entry.month === props.month) ?? -1,
)
const entry = computed(() => file.value?.months[index.value])
const monthFigures = computed(() => figures.value?.months[index.value])
const canEdit = computed(() => !isReadOnly.value && !file.value?.closedOn)
const { isOpen, setOpen, openQuery } = useOpenSections()

// The estimated values the form marks: none on a closed or read-only period.
const estimatedKeys = computed(() =>
  // A read-only schema v2 month still shows its estimated inputs (ADR 0013).
  (canEdit.value || file.value?.schemaVersion === SCHEMA_VERSION_2) && entry.value
    ? estimatedKeysOf(entry.value)
    : [],
)

const isEstimatedLine = (line: PeriodLine) => estimatedKeys.value.includes(line.id)
// Only where the month can be edited: elsewhere the whole form is disabled.
const isLockedLine = (line: PeriodLine) =>
  canEdit.value && isLockedCell(file.value!, props.month, line.id)
// The id of the message that describes the field, if any.
function describedBy(line: PeriodLine) {
  if (isLockedLine(line)) return `locked-${line.id}`
  return isEstimatedLine(line) ? `estimated-${line.id}` : undefined
}

// The icon of a section (none on a closed or read-only period): a warning wins over the hourglass,
// which replaces the check.
function statusOf(sectionId: string): 'warning' | 'estimated' | 'complete' | undefined {
  if (!canEdit.value || !entry.value) return undefined
  const warned = Object.keys(monthFigures.value?.warnings ?? {}).some((id) =>
    id.startsWith(`${sectionId}.`),
  )
  if (warned) return 'warning'
  if (estimatedKeys.value.some((key) => key.startsWith(`${sectionId}.`))) return 'estimated'
  return monthCompleteness(entry.value).sections[sectionId as SectionName] ? 'complete' : undefined
}

// The lines the month shows: its inputs and figures, minus the lines of the inactive tariff mode.
const sections = computed(() =>
  SECTIONS.map((section) => ({
    ...section,
    lines: LINES.filter(
      (line) =>
        line.section === section.id && !!entry.value && !isInactiveTariffLine(line, entry.value),
    ),
  })),
)

const valueOf = (line: PeriodLine) => line.read(entry.value!, monthFigures.value!)

const invalid = ref(new Set<string>())

// The enum lines are switches, not text: their choices, shown as the French labels `parseField` reads.
const CHOICES: Record<string, string[]> = {
  'electricity.tariffMode': [fr.period.table.values.base, fr.period.table.values.hchp],
  'electricity.subscriptionUnit': [fr.period.table.values.day, fr.period.table.values.month],
}

// The advance suggestion: one click sets the period's expected advance on a month that has none.
const suggestsAdvance = (line: PeriodLine) =>
  canEdit.value && line.id === 'common.tenantBillAdvance' && valueOf(line) === 0

// Focuses the requested field when the form appears (the period may still be loading).
const form = ref<HTMLFormElement>()
watch(form, (el) => {
  if (props.field) el?.querySelector<HTMLElement>(`[data-testid="field-${props.field}"]`)?.focus()
})

// Unchanged saves nothing, emptying removes the value, a text that is no value is marked.
function onBlur(line: PeriodLine, event: Event) {
  const field = event.target as HTMLInputElement
  invalid.value.delete(line.id)
  if (field.value === fieldText(line, valueOf(line))) return
  const value = parseField(line, field.value)
  if (value === undefined) {
    invalid.value.add(line.id)
    return
  }
  const saved = setCell(props.month, line.id, value)
  // A value different from the estimate is the real one; the same value leaves the key.
  if (estimatedKeys.value.includes(line.id) && value !== valueOf(line)) {
    void removeEstimatedKeys(props.month, [line.id])
  }
  if (line.id === 'electricity.tariffMode') void saved.then(() => clearStaleEstimates(props.month))
  // Case 8: a value of a month with later months may be applied to them (a removal is not offered).
  const found = value === null ? undefined : applyOffer(file.value!, props.month, line.id, value)
  if (found && value !== null) {
    offer.value = {
      ...found,
      section: fr.period.table.sections[line.section],
      line: line.label,
      value: formatValue(line.kind, value),
    }
  }
}

// The apply dialog (Case 8): "Oui" queues every patch of the offer, anything else changes nothing more.
const offer = ref<(Offer & { section: string; line: string; value: string }) | undefined>()
function answer(yes: boolean) {
  if (yes && offer.value)
    for (const p of offer.value.patches) void setCell(p.month, p.field, p.value)
  offer.value = undefined
}
</script>

<template>
  <NotFound
    v-if="file && !entry"
    :message="fr.period.month.notFound"
    :back-to="`/periods/${periodId}`"
    :back-label="fr.period.month.backToPeriod"
  />
  <form
    v-else-if="file && entry && monthFigures"
    ref="form"
    class="mx-auto flex w-full max-w-6xl flex-col gap-4 md:rounded-lg md:border md:p-6 md:shadow-sm"
    @submit.prevent
  >
    <!-- Stays in view while the form scrolls. -->
    <div class="sticky top-2 z-10 flex flex-wrap items-center gap-2 self-start">
      <Button
        :as="RouterLink"
        accent
        :to="{ path: `/periods/${periodId}`, query: openQuery }"
        class="inline-flex items-center gap-2"
        data-testid="to-table"
      >
        <span aria-hidden="true">&lt;</span>
        {{ fr.period.month.toTable }}
      </Button>
      <Button
        :as="RouterLink"
        :to="`/periods/${periodId}/settlement`"
        data-testid="settlement-link"
      >
        {{ fr.period.settlement.link }}
      </Button>
    </div>
    <h2 class="text-xl font-semibold">{{ fr.period.month.title }}</h2>
    <ClosedNotice v-if="file.closedOn" :closed-on="file.closedOn" />
    <div
      v-if="canEdit && isEstimatedMonth(entry)"
      role="status"
      class="text-theme-warning text-sm"
      data-testid="estimated-notice"
    >
      <p>{{ fr.period.month.estimatedNotice }}</p>
    </div>
    <label class="flex flex-col gap-1">
      {{ fr.period.month.picker }}
      <select
        class="rounded border px-2 py-1"
        data-testid="month-picker"
        :value="month"
        @change="
          router.push({
            path: `/periods/${periodId}/months/${($event.target as HTMLSelectElement).value}`,
            query: openQuery,
          })
        "
      >
        <option v-for="m in file.months" :key="m.month" :value="m.month">{{ m.month }}</option>
      </select>
    </label>
    <component
      :is="section.id === 'common' ? 'fieldset' : 'details'"
      v-for="section in sections"
      :key="section.id"
      class="flex flex-col gap-2"
      :open="section.id === 'common' ? undefined : isOpen(section.id)"
      :data-testid="`panel-${section.id}`"
    >
      <legend v-if="section.id === 'common'" class="font-semibold">{{ section.label }}</legend>
      <!-- The query is the single source of truth: the click is not left to the browser. -->
      <summary
        v-else
        class="flex cursor-pointer items-center gap-2 font-semibold"
        @click.prevent="setOpen(section.id, !isOpen(section.id))"
        @keydown.right.prevent="setOpen(section.id, true)"
        @keydown.left.prevent="setOpen(section.id, false)"
      >
        <IconChevronDown
          class="size-4 transition-transform"
          :class="{ '-rotate-90': !isOpen(section.id) }"
          aria-hidden="true"
        />
        {{ section.label }}
        <IconCircleCheck
          v-if="statusOf(section.id) === 'complete'"
          class="text-theme-success size-4"
          role="img"
          :aria-label="fr.period.month.sectionComplete"
          :data-testid="`status-${section.id}`"
        />
        <IconTriangleAlert
          v-else-if="statusOf(section.id) === 'warning'"
          class="text-theme-warning size-4"
          role="img"
          :aria-label="fr.period.month.sectionWarning"
          :data-testid="`status-${section.id}`"
        />
        <IconHourglass
          v-else-if="statusOf(section.id) === 'estimated'"
          class="text-theme-warning size-4"
          role="img"
          :aria-label="fr.period.month.sectionEstimated"
          :data-testid="`status-${section.id}`"
        />
      </summary>
      <template v-for="line in section.lines" :key="line.id">
        <div v-if="line.computed" class="flex justify-between" :data-testid="`figure-${line.id}`">
          <span>{{ line.label }}</span>
          <output class="font-medium tabular-nums">{{
            valueOf(line) === undefined
              ? fr.period.table.empty
              : formatValue(line.kind, valueOf(line)!)
          }}</output>
        </div>
        <template v-else>
          <label
            class="flex flex-col gap-1"
            :class="{ 'text-theme-warning': isEstimatedLine(line) }"
          >
            <span class="flex items-center gap-1">
              <IconHourglass v-if="isEstimatedLine(line)" class="size-4" aria-hidden="true" />
              {{ line.label }}
            </span>
            <select
              v-if="CHOICES[line.id]"
              class="disabled:bg-muted disabled:text-muted-foreground rounded border px-2 py-1 disabled:cursor-not-allowed"
              :data-testid="`field-${line.id}`"
              :value="fieldText(line, valueOf(line))"
              :disabled="!canEdit"
              @change="onBlur(line, $event)"
            >
              <option v-for="choice in CHOICES[line.id]" :key="choice" :value="choice">
                {{ choice }}
              </option>
            </select>
            <input
              v-else
              class="read-only:bg-muted read-only:text-muted-foreground rounded border px-2 py-1 read-only:cursor-not-allowed"
              :class="{
                'ring-destructive ring-2': invalid.has(line.id),
                'border-theme-warning': isEstimatedLine(line),
              }"
              :data-testid="`field-${line.id}`"
              :type="line.kind === 'date' ? 'date' : 'text'"
              :inputmode="inputMode(line.kind)"
              :value="fieldText(line, valueOf(line))"
              :disabled="!canEdit || !isEditableLine(line, entry)"
              :readonly="isLockedLine(line)"
              :aria-invalid="invalid.has(line.id)"
              :aria-describedby="describedBy(line)"
              @blur="onBlur(line, $event)"
            />
          </label>
          <Button
            v-if="suggestsAdvance(line)"
            type="button"
            accent
            class="self-start"
            :data-testid="`suggest-${line.id}`"
            @click="setCell(month, line.id, file.monthlyTenantBillAdvance)"
          >
            {{
              fr.period.month.suggestAdvance.replace(
                '{amount}',
                formatValue('money', file.monthlyTenantBillAdvance),
              )
            }}
          </Button>
          <p v-if="isLockedLine(line)" :id="`locked-${line.id}`" class="text-theme-warning text-sm">
            {{ fr.period.month.firstStartDateLocked }}
          </p>
          <p
            v-if="isEstimatedLine(line)"
            class="text-theme-warning text-sm"
            :id="`estimated-${line.id}`"
            :data-testid="`estimated-${line.id}`"
          >
            {{ fr.period.estimated.enterReal }}
            <button
              type="button"
              class="underline"
              :data-testid="`confirm-${line.id}`"
              @click="removeEstimatedKeys(month, [line.id])"
            >
              {{ fr.period.estimated.confirm }}
            </button>
          </p>
          <p v-if="invalid.has(line.id)" role="alert" class="text-destructive text-sm">
            {{ fr.period.month.invalid }}
          </p>
          <p
            v-else-if="monthFigures.warnings[line.id]"
            role="status"
            class="text-sm text-theme-warning"
            :data-testid="`warning-${line.id}`"
          >
            {{ fr.period.table.warnings[monthFigures.warnings[line.id]!] }}
          </p>
        </template>
      </template>
    </component>
    <ApplyDialog
      :offer="offer"
      :section="offer?.section ?? ''"
      :line="offer?.line ?? ''"
      :value="offer?.value ?? ''"
      @answer="answer"
    />
  </form>
</template>
