<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { fr } from '@/i18n/fr'

// shortcut: a span role="button" inside the tile link; a stretched-link card with a real button is #239
// The tooltip opens on keyboard focus and on click or tap, not on hover only. A second click or tap, a click
// outside, blur or Escape closes it. A mouse click focuses first: that click must not close what focus opened.
const open = ref(false)
const focusOpened = ref(false)
const root = ref<HTMLElement>()
const tipId = useId()

function toggle() {
  if (focusOpened.value) focusOpened.value = false
  else open.value = !open.value
}
function onFocus() {
  open.value = true
  focusOpened.value = true
}
function onBlur() {
  open.value = false
  focusOpened.value = false
}
const closeOutside = (event: Event) => {
  if (!root.value?.contains(event.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('click', closeOutside))
onBeforeUnmount(() => document.removeEventListener('click', closeOutside))
</script>

<template>
  <span ref="root" class="relative inline-flex align-middle">
    <span
      role="button"
      tabindex="0"
      class="text-theme-warning inline-flex"
      :aria-label="fr.period.settlement.provisionalWarning"
      :aria-describedby="open ? tipId : undefined"
      data-testid="provisional-warning"
      @focus="onFocus"
      @blur="onBlur"
      @click.prevent.stop="toggle"
      @keydown.enter.prevent.stop="toggle"
      @keydown.space.prevent.stop="toggle"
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
