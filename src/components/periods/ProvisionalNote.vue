<script setup lang="ts">
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { fr } from '@/i18n/fr'

withDefaults(defineProps<{ icon?: boolean }>(), { icon: true })
</script>

<template>
  <p class="text-theme-warning flex items-start gap-2">
    <IconTriangleAlert v-if="icon" class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
    {{ fr.period.settlement.provisionalWarning }}
  </p>
</template>
