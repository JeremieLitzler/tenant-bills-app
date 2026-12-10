<script setup lang="ts">
import { RouterLink } from 'vue-router'

import UpgradePeriodFileFromV2ToV3 from '@/components/periods/UpgradePeriodFileFromV2ToV3.vue'
import { Button } from '@/components/ui/button'
import { usePeriods } from '@/composables/usePeriods'
import { fr } from '@/i18n/fr'

const { periodsToUpgrade } = usePeriods()
</script>

<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-4">
    <h1 class="text-2xl font-semibold">{{ fr.upgrade.title }}</h1>
    <UpgradePeriodFileFromV2ToV3 v-if="periodsToUpgrade.length" />
    <div v-else class="flex flex-col items-start gap-4">
      <p data-testid="upgrade-up-to-date">{{ fr.upgrade.upToDate }}</p>
      <Button :as="RouterLink" to="/" data-testid="upgrade-home">{{ fr.upgrade.backHome }}</Button>
    </div>
  </div>
</template>
