<script setup lang="ts">
// The warning banner (docs/design-system.md). The caller sets the role.
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
</script>

<template>
  <div
    class="border-theme-warning bg-theme-warning/10 text-foreground flex items-start gap-3 rounded-lg border p-3"
  >
    <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
    <slot />
  </div>
</template>
