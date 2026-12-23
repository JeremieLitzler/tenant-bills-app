<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import UpgradePeriodFileFromV2ToV3 from '@/components/periods/UpgradePeriodFileFromV2ToV3.vue'
import UpgradePeriodFileFromV3ToV4 from '@/components/periods/UpgradePeriodFileFromV3ToV4.vue'
import { Button } from '@/components/ui/button'
import WarningBox from '@/components/WarningBox.vue'
import { useOnline } from '@/composables/useOnline'
import { usePeriods } from '@/composables/usePeriods'
import { fr } from '@/i18n/fr'

const {
  periodsToUpgrade,
  periodsNotUpgradable,
  periodsToRename,
  closedV2Periods,
  isBelowV3,
  renaming,
  loadAllPeriods,
} = usePeriods()
const { online } = useOnline()

// Read on opening, and again when the network is back.
const loaded = ref<boolean>()
watch(
  online,
  async (isOnline, wasOnline) => {
    if (isOnline || wasOnline === undefined) loaded.value = await loadAllPeriods()
  },
  { immediate: true },
)
</script>

<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col items-start gap-4">
    <h1 class="text-2xl font-semibold">{{ fr.upgrade.title }}</h1>
    <UpgradePeriodFileFromV2ToV3 v-if="periodsToUpgrade.length" />
    <p v-if="periodsNotUpgradable.length" data-testid="upgrade-blocked">
      {{ fr.upgrade.notUpgradable(periodsNotUpgradable.map((p) => p.id)) }}
    </p>
    <WarningBox v-if="closedV2Periods.length" role="status" data-testid="upgrade-v2-closed">
      <p>{{ fr.upgrade.closedV2(closedV2Periods) }}</p>
    </WarningBox>
    <UpgradePeriodFileFromV3ToV4 v-if="renaming || (periodsToRename.length && !isBelowV3)" />
    <output v-if="loaded === false" class="block" data-testid="upgrade-incomplete">
      {{ fr.upgrade.incomplete }}
    </output>
    <p
      v-else-if="
        loaded &&
        !periodsToUpgrade.length &&
        !periodsNotUpgradable.length &&
        !periodsToRename.length &&
        !isBelowV3
      "
      data-testid="upgrade-up-to-date"
    >
      {{ fr.upgrade.upToDate }}
    </p>
    <Button :as="RouterLink" to="/" data-testid="upgrade-home">{{ fr.upgrade.backHome }}</Button>
  </div>
</template>
