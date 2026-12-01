<script setup lang="ts">
// The page shown when a path, a period or a month does not exist (#15): the page-level banner of
// docs/design-system.md with a link back below it. Never redirects, so the landlord sees the typo.
import { RouterLink } from 'vue-router'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { Button } from '@/components/ui/button'

defineProps<{ message: string; backTo: string; backLabel: string }>()
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col items-center gap-4">
    <div
      role="status"
      class="border-theme-warning bg-theme-warning/10 text-foreground flex items-start gap-3 rounded-lg border p-3"
    >
      <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p data-testid="not-found-message">{{ message }}</p>
    </div>
    <Button :as="RouterLink" :to="backTo" data-testid="not-found-back">{{ backLabel }}</Button>
  </div>
</template>
