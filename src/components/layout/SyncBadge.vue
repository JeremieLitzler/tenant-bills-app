<script setup lang="ts">
import IconCircleCheck from '@/components/icons/IconCircleCheck.vue'
import IconCircleX from '@/components/icons/IconCircleX.vue'
import IconLoaderCircle from '@/components/icons/IconLoaderCircle.vue'
import IconWifiOff from '@/components/icons/IconWifiOff.vue'
import { computed, onScopeDispose, ref, watch } from 'vue'

import { usePeriods } from '@/composables/usePeriods'
import { AUTO_CLOSE_MS } from '@/composables/useToasts'
import type { SyncState } from '@/composables/useSaveQueue'
import { fr } from '@/i18n/fr'

const { pendingCount, syncState } = usePeriods()

const tint: Record<SyncState, string> = {
  idle: 'bg-theme-success',
  saving: 'bg-theme-info',
  offline: 'bg-muted-foreground',
  error: 'bg-theme-error',
}
const icon = {
  idle: IconCircleCheck,
  saving: IconLoaderCircle,
  offline: IconWifiOff,
  error: IconCircleX,
}

// Same delay as the success toasts: green is good news, not worth the screen space.
const greenBarShown = ref(true)
let hideTimer: ReturnType<typeof setTimeout> | undefined
watch(
  syncState,
  (state) => {
    clearTimeout(hideTimer)
    greenBarShown.value = true
    if (state === 'idle') hideTimer = setTimeout(() => (greenBarShown.value = false), AUTO_CLOSE_MS)
  },
  { immediate: true },
)
onScopeDispose(() => clearTimeout(hideTimer))

const detail = computed(() => {
  const pendingPrefix = pendingCount.value > 0 ? `${fr.shell.pending(pendingCount.value)}. ` : ''
  return `${pendingPrefix}${fr.shell.syncDetail[syncState.value]}`
})
</script>

<template>
  <!-- Sticky full-width banner: the landlord sees what is not saved while scrolling. -->
  <!-- The live region stays in the DOM when the green bar hides, so a later error is announced. -->
  <div
    class="sticky top-0 z-10 -mx-4"
    :class="{ '-mt-6 mb-4': greenBarShown }"
    role="status"
    data-testid="sync-region"
  >
    <div
      v-if="greenBarShown"
      class="text-background px-4 py-2"
      :class="tint[syncState]"
      data-testid="sync-badge"
    >
      <div class="mx-auto flex max-w-3xl items-center gap-3">
        <component
          :is="icon[syncState]"
          class="size-6 shrink-0"
          :class="{ 'animate-spin': syncState === 'saving' }"
          aria-hidden="true"
        />
        <div class="flex-1">
          <p class="text-base leading-tight font-bold" data-testid="sync-state">
            {{ fr.shell.syncState[syncState] }}
          </p>
          <p class="text-xs leading-tight opacity-90" data-testid="sync-detail">{{ detail }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
