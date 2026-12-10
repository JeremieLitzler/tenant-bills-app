<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { fr } from '@/i18n/fr'

// The tooltip opens on keyboard focus, on mouse hover and on click or tap. A second click or tap, a click
// outside, blur or Escape closes it. A mouse click comes after the hover and the focus: that click must not close what they opened.
const open = ref(false)
const focusOpened = ref(false)
const root = ref<HTMLElement>()
const tipId = useId()
const tip = ref<HTMLElement>()
const shift = ref(0)

// The tooltip is anchored to the icon, which can sit near either screen edge: slide it back inside the viewport.
watch(open, async (isOpen) => {
  shift.value = 0
  if (!isOpen) return
  await nextTick()
  if (!tip.value) return
  const margin = 8 // keep in step with the 1rem of max-w-[calc(100vw-1rem)] below
  const { left, right } = tip.value.getBoundingClientRect()
  const viewportWidth = document.documentElement.clientWidth
  if (left < margin) shift.value = margin - left
  else if (right > viewportWidth - margin) shift.value = viewportWidth - margin - right
})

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
const close = () => (open.value = false)
onMounted(() => {
  document.addEventListener('click', closeOutside)
  window.addEventListener('resize', close) // a rotation would leave a stale shift
})
onBeforeUnmount(() => {
  document.removeEventListener('click', closeOutside)
  window.removeEventListener('resize', close)
})
</script>

<template>
  <span ref="root" class="relative inline-flex align-middle">
    <button
      type="button"
      class="text-theme-warning focus-visible:outline-foreground -m-1.5 inline-flex rounded-md p-1.5 focus-visible:outline-2 focus-visible:outline-offset-2"
      :aria-label="fr.period.settlement.provisionalWarning"
      :aria-describedby="open ? tipId : undefined"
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
    <span
      v-if="open"
      :id="tipId"
      ref="tip"
      :style="{ transform: `translateX(${shift}px)` }"
      role="tooltip"
      class="bg-popover text-popover-foreground absolute top-full right-0 z-30 mt-1 w-64 max-w-[calc(100vw-1rem)] rounded-md border p-2 text-sm font-normal"
      data-testid="provisional-tooltip"
      >{{ fr.period.settlement.provisionalWarning }}</span
    >
  </span>
</template>
