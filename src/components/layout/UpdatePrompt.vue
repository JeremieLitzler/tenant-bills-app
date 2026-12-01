<script setup lang="ts">
// Tells the landlord a new version is waiting, as a persistent info toast with a "Recharger" button.
// The version is applied only on that click, never by itself, so an update cannot interrupt typing;
// queued edits live in IndexedDB and survive the reload. Renders nothing itself.
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { watch } from 'vue'

import { useToasts } from '@/composables/useToasts'
import { fr } from '@/i18n/fr'

const { needRefresh, updateServiceWorker } = useRegisterSW()
const { notify } = useToasts()

watch(
  needRefresh,
  (waiting) => {
    if (!waiting) return
    notify({
      level: 'info',
      message: fr.updatePwa.message,
      persistent: true,
      action: { label: fr.updatePwa.reload, onClick: () => void updateServiceWorker(true) },
    })
  },
  { immediate: true },
)
</script>

<template><span hidden /></template>
