<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import NewPeriod from '@/components/periods/NewPeriod.vue'
import PeriodListItem from '@/components/periods/PeriodListItem.vue'
import { Button } from '@/components/ui/button'
import { useOnline } from '@/composables/useOnline'
import { usePeriods } from '@/composables/usePeriods'
import { fr } from '@/i18n/fr'

const periods = usePeriods()
const { online } = useOnline()

const sorted = computed(() => [...periods.periodIds.value].sort())
const newestFirst = computed(() => [...sorted.value].reverse())

onMounted(() => {
  void periods.loadPeriodIds()
})

// A cached list is reloaded once the network is back (issue #155).
watch(online, (isOnline) => {
  if (isOnline && periods.listFromCopy.value) void periods.loadPeriodIds()
})
</script>

<template>
  <section class="flex flex-col gap-4">
    <p v-if="periods.listStatus.value === 'loading'" data-testid="periods-loading">
      {{ fr.periods.loading }}
    </p>
    <!-- The toast tells what failed (usePeriods); the page only offers to load again. -->
    <Button
      v-else-if="
        periods.listStatus.value === 'error' || periods.listStatus.value === 'misconfigured'
      "
      data-testid="periods-retry"
      @click="periods.loadPeriodIds()"
    >
      {{ fr.periods.retry }}
    </Button>
    <p
      v-else-if="periods.listStatus.value === 'ready' && periods.periodIds.value.length === 0"
      data-testid="periods-empty"
    >
      {{ fr.periods.empty }}
    </p>
    <ul v-else class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <PeriodListItem
        v-for="id in newestFirst"
        :key="id"
        :id="id"
        :previous-id="sorted[sorted.indexOf(id) - 1]"
        :next-id="sorted[sorted.indexOf(id) + 1]"
      />
    </ul>
    <NewPeriod
      v-if="periods.listStatus.value === 'ready' || periods.listStatus.value === 'loading'"
    />
  </section>
</template>
