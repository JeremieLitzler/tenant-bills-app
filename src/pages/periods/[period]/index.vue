<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import NotFound from '@/components/NotFound.vue'
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'

import CloseChecklist from '@/components/periods/CloseChecklist.vue'
import ClosePeriod from '@/components/periods/ClosePeriod.vue'
import ClosedNotice from '@/components/periods/ClosedNotice.vue'
import PeriodSettings from '@/components/periods/PeriodSettings.vue'
import PeriodTable from '@/components/periods/PeriodTable.vue'
import { Button } from '@/components/ui/button'
import { usePeriod } from '@/composables/usePeriods'
import {
  type PeriodFileProblem,
  SCHEMA_VERSION_2,
  SCHEMA_VERSION_3,
} from '@/domain/validatePeriodFile'
import { fr } from '@/i18n/fr'

const route = useRoute('/periods/[period]/')
const period = usePeriod(() => route.params.period, { checkRemote: true })

// Demo of #48 until F5 (#32) builds the table: `setCell('2026-09', 'internet.billedAmount', 21)`
// in the browser console edits the open period. Development only; remove with the table's arrival.
if (import.meta.env.DEV) {
  window.setCell = period.setCell
  onBeforeUnmount(() => delete window.setCell)
}
// The settlement link sits beside the closing button; without that column it stands alone.
const showsClosing = computed(() => !!period.closeChecks.value && !period.file.value?.closedOn)

// An open v2 or v3 file whose only problem is its version: the upgrade makes it writable.
function problemText({ code }: PeriodFileProblem) {
  const version = period.file.value?.schemaVersion
  return code === 'schema-version' &&
    period.problems.value.length === 1 &&
    (version === SCHEMA_VERSION_2 || version === SCHEMA_VERSION_3)
    ? fr.period.needsUpgrade
    : fr.period.problems[code]
}
</script>

<template>
  <p v-if="period.status.value === 'loading'" data-testid="period-loading">
    {{ fr.period.loading }}
  </p>
  <NotFound
    v-else-if="period.status.value === 'not-found'"
    :message="fr.period.notFound(route.params.period)"
    back-to="/"
    :back-label="fr.notFound.backToPeriods"
  />
  <!-- The toast tells what failed (usePeriod); the page only offers to load again. -->
  <div v-else-if="period.status.value === 'error' || period.status.value === 'misconfigured'">
    <Button data-testid="period-retry" @click="period.retry()">{{ fr.period.retry }}</Button>
  </div>
  <div v-else class="flex flex-col gap-4">
    <div class="mx-auto grid w-full max-w-6xl gap-4 md:grid-cols-[auto_1fr] md:gap-x-12">
      <div class="flex flex-col gap-4" data-testid="period-col-1">
        <div class="flex items-center gap-4">
          <Button :as="RouterLink" to="/" data-testid="period-back"
            ><span aria-hidden="true">&lt;</span> {{ fr.period.back }}</Button
          >
          <h1 class="text-2xl font-semibold">
            {{ period.label.value }}
          </h1>
          <Button
            variant="outline"
            data-testid="period-refresh"
            :disabled="!period.canRefresh.value"
            @click="period.refresh()"
          >
            {{
              period.refreshStatus.value === 'refreshing'
                ? fr.period.refresh.refreshing
                : fr.period.refresh.button
            }}
          </Button>
        </div>
        <div
          v-if="period.isReadOnly.value"
          role="status"
          data-testid="period-read-only"
          class="border-theme-warning bg-theme-warning/10 text-foreground flex items-start gap-3 rounded-lg border p-3"
        >
          <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p>{{ fr.period.readOnlyNotice }}</p>
            <ul class="list-disc pl-6">
              <li v-for="problem in period.problems.value" :key="problem.code">
                {{ problemText(problem) }}{{ fr.period.atMonths(problem.months) }}
              </li>
            </ul>
            <RouterLink
              v-if="period.problems.value.some((p) => p.code === 'schema-version')"
              to="/upgrade"
              class="underline"
              data-testid="upgrade-link"
              >{{ fr.period.upgradeLink }}</RouterLink
            >
          </div>
        </div>
        <div
          v-if="period.warnings.value.length"
          role="status"
          data-testid="period-warnings"
          class="border-theme-warning bg-theme-warning/10 text-foreground flex items-start gap-3 rounded-lg border p-3"
        >
          <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p>{{ fr.period.warningNotice }}</p>
            <ul class="list-disc pl-6">
              <li v-for="warning in period.warnings.value" :key="warning.code">
                {{ fr.period.warnings[warning.code] }}{{ fr.period.atMonths(warning.months) }}
              </li>
            </ul>
          </div>
        </div>
        <Button
          v-if="!showsClosing"
          :as="RouterLink"
          :to="`/periods/${route.params.period}/settlement`"
          class="self-start"
          data-testid="settlement-link"
          >{{ fr.period.settlement.link }}</Button
        >
        <ClosedNotice v-if="period.file.value?.closedOn" :closed-on="period.file.value.closedOn" />
        <Button
          v-if="period.nextMonth.value === 'available'"
          accent
          class="self-start"
          data-testid="initialize-month"
          @click="period.initializeNextMonth()"
        >
          {{ fr.period.initializeMonth.button }}
        </Button>
        <div
          v-else-if="period.nextMonth.value === 'incomplete'"
          role="status"
          data-testid="initialize-month-incomplete"
          class="border-theme-warning bg-theme-warning/10 text-foreground flex items-start gap-3 rounded-lg border p-3"
        >
          <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p>{{ fr.period.initializeMonth.incomplete }}</p>
        </div>
        <PeriodSettings :period-id="route.params.period" />
      </div>
      <div
        v-if="period.closeChecks.value && !period.file.value?.closedOn"
        class="flex flex-col items-start gap-4"
        data-testid="period-col-2"
      >
        <div class="flex flex-wrap items-center gap-4">
          <ClosePeriod
            v-if="period.file.value && !period.isReadOnly.value"
            :disabled="!period.canClose.value"
            :months-without-advance="period.monthsWithoutAdvance.value"
            @confirm="period.close()"
          />
          <Button
            :as="RouterLink"
            :to="`/periods/${route.params.period}/settlement`"
            data-testid="settlement-link"
            >{{ fr.period.settlement.link }}</Button
          >
        </div>
        <CloseChecklist
          :checks="period.closeChecks.value"
          :incomplete-months="period.incompleteMonths.value"
        />
      </div>
    </div>
    <PeriodTable :period-id="route.params.period" />
  </div>
</template>
