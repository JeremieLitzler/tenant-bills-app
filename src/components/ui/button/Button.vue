<script setup lang="ts">
// A button look. The base is the "No" button (outlined); `accent` is the "Yes" button (filled),
// `warning` a button that confirms a risky step (warning color, `--theme-warning-foreground` text).
// `as` renders it as another element or component (a `RouterLink`); extra attributes pass through.
import { computed, type Component } from 'vue'

import { cn } from '@/lib/utils'

const props = withDefaults(
  defineProps<{ accent?: boolean; warning?: boolean; as?: string | Component }>(),
  { as: 'button' },
)

const variant = computed(() => {
  if (props.warning)
    return 'bg-theme-warning ring-theme-warning/60 text-theme-warning-foreground not-disabled:hover:bg-[color-mix(in_oklab,var(--theme-warning),black_15%)] hover:ring-2 hover:ring-offset-2 focus-visible:ring-2 focus-visible:ring-offset-2'
  if (props.accent)
    return 'bg-primary text-primary-foreground not-disabled:hover:bg-[color-mix(in_oklab,var(--primary),black_15%)]'
  return 'bg-background border border-button-border not-disabled:hover:bg-muted'
})
</script>

<template>
  <component
    :is="as"
    :class="
      cn(
        'focus-visible:outline-foreground rounded-md px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2',
        variant,
      )
    "
  >
    <slot />
  </component>
</template>
