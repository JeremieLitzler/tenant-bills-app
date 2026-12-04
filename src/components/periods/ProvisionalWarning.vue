<script setup lang="ts">
import { ref, useId } from 'vue'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { fr } from '@/i18n/fr'

// The tooltip opens on keyboard focus and on click or tap, not on hover only; blur or Escape closes it (click only opens: a mouse click focuses first).
// Click is stopped so the icon works inside the home page tile link.
const open = ref(false)
const tipId = useId()
</script>

<template>
  <span class="relative inline-flex align-middle">
    <span
      role="button"
      tabindex="0"
      class="text-theme-warning inline-flex"
      :aria-label="fr.period.settlement.provisionalWarning"
      :aria-describedby="open ? tipId : undefined"
      data-testid="provisional-warning"
      @focus="open = true"
      @blur="open = false"
      @click.prevent.stop="open = true"
      @keydown.enter.prevent.stop="open = true"
      @keydown.space.prevent.stop="open = true"
      @keydown.esc="open = false"
    >
      <IconTriangleAlert class="size-5" aria-hidden="true" />
    </span>
    <span
      v-if="open"
      :id="tipId"
      role="tooltip"
      class="bg-popover text-popover-foreground absolute top-full right-0 z-30 mt-1 w-64 rounded-md border p-2 text-sm font-normal"
      data-testid="provisional-tooltip"
      >{{ fr.period.settlement.provisionalWarning }}</span
    >
  </span>
</template>
