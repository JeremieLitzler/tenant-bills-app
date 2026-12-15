<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { fr } from '@/i18n/fr'

// The warning icon is the trigger only: the parent shows the message where it has room (v-model:open).
// It opens on keyboard focus, on mouse hover and on click or tap. A second click or tap, a click outside,
// blur or Escape closes it. A mouse click comes after the hover and the focus: that click must not close what they opened.
const open = defineModel<boolean>('open', { default: false })
const focusOpened = ref(false)
const root = ref<HTMLElement>()

function toggle() {
  if (focusOpened.value) focusOpened.value = false
  else open.value = !open.value
}
function onFocus() {
  open.value = true
  focusOpened.value = true
}
function onHover(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return // a tap fires its own click
  open.value = true
  focusOpened.value = true
}
function onLeave(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || document.activeElement === event.currentTarget) return
  open.value = false
  focusOpened.value = false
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
  <span ref="root" class="inline-flex align-middle">
    <button
      type="button"
      class="text-theme-warning focus-visible:outline-foreground -m-1.5 inline-flex rounded-md p-1.5 focus-visible:outline-2 focus-visible:outline-offset-2"
      :aria-label="fr.period.settlement.provisionalWarning"
      :aria-expanded="open"
      data-testid="provisional-warning"
      @focus="onFocus"
      @pointerenter="onHover"
      @pointerleave="onLeave"
      @blur="onBlur"
      @click.stop="toggle"
      @keydown.esc="open = false"
    >
      <IconTriangleAlert class="size-5" aria-hidden="true" />
    </button>
  </span>
</template>
