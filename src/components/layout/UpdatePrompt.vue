<script setup lang="ts">
// Tells the landlord a new version is waiting. The version is applied only on "Recharger", never
// by itself, so an update cannot interrupt typing; queued edits live in IndexedDB and survive the reload.
import { useRegisterSW } from 'virtual:pwa-register/vue'

import IconInfo from '@/components/icons/IconInfo.vue'
import { fr } from '@/i18n/fr'

const { needRefresh, updateServiceWorker } = useRegisterSW()
</script>

<template>
  <div
    v-if="needRefresh"
    role="status"
    data-testid="update-prompt"
    class="border-theme-info bg-theme-info/10 text-foreground flex items-start gap-3 rounded-lg border p-3"
  >
    <IconInfo class="text-theme-info mt-0.5 size-5 shrink-0" aria-hidden="true" />
    <p class="flex-1 text-sm">{{ fr.update.message }}</p>
    <button type="button" class="text-sm underline" @click="updateServiceWorker(true)">
      {{ fr.update.reload }}
    </button>
  </div>
</template>
