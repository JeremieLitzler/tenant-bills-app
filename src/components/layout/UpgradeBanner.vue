<script setup lang="ts">
// A full-width band, like the sync badge, on every page while a period needs an upgrade step (an
// open v2 one, or any v3 one). It reads the periods loaded so far, so a deep link shows it only
// after the list or such a period loaded.
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { usePeriods } from '@/composables/usePeriods'
import { fr } from '@/i18n/fr'

const { periodsToUpgrade, periodsToRename } = usePeriods()
const count = computed(() => periodsToUpgrade.value.length + periodsToRename.value.length)
const route = useRoute()
</script>

<template>
  <div
    v-if="count && route.path !== '/upgrade'"
    role="status"
    data-testid="upgrade-banner"
    class="bg-theme-warning text-background px-4 py-2"
  >
    <p class="mx-auto flex max-w-3xl items-center gap-3 text-sm font-bold">
      <IconTriangleAlert class="size-6 shrink-0" aria-hidden="true" />
      <span>
        {{ fr.upgrade.banner(count) }}
        <RouterLink to="/upgrade" class="underline">{{ fr.upgrade.bannerLink }}</RouterLink>
      </span>
    </p>
  </div>
</template>
