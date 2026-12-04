<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
  containerClass?: HTMLAttributes['class']
  // For a table whose container carries no role: the count belongs on the <table> itself.
  tableAriaColcount?: number
}>()
</script>

<template>
  <div
    data-slot="table-container"
    :class="cn('relative w-full overflow-x-auto', props.containerClass)"
  >
    <table
      data-slot="table"
      :aria-colcount="props.tableAriaColcount"
      :class="cn('w-full caption-bottom text-sm', props.class)"
    >
      <slot />
    </table>
  </div>
</template>
