<script setup lang="ts">
// A one-line notice on every page while an open period needs the schema v3 upgrade. It reads the
// periods loaded so far, so a deep link shows it only after the list or an open v2 period loaded.
import { RouterLink, useRoute } from 'vue-router'

import { usePeriods } from '@/composables/usePeriods'
import { fr } from '@/i18n/fr'

const { periodsToUpgrade } = usePeriods()
const route = useRoute()
</script>

<template>
  <p
    v-if="periodsToUpgrade.length && route.path !== '/upgrade'"
    role="status"
    data-testid="upgrade-banner"
    class="border-b px-4 py-2 text-sm"
  >
    {{ fr.upgrade.banner }}
    <RouterLink to="/upgrade" class="underline">{{ fr.upgrade.bannerLink }}</RouterLink>
  </p>
</template>
