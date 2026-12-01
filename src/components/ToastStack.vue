<script setup lang="ts">
// The global toasts, on reka-ui's Toast primitives. An info or success toast closes by itself after 5 seconds
// (the timer pauses on hover and focus); warning and error stay until closed. No swipe, no
// animation, and a toast never takes the focus.
import IconCircleCheck from '@/components/icons/IconCircleCheck.vue'
import IconCircleX from '@/components/icons/IconCircleX.vue'
import IconInfo from '@/components/icons/IconInfo.vue'
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import IconX from '@/components/icons/IconX.vue'
import { ToastClose, ToastDescription, ToastProvider, ToastRoot, ToastViewport } from 'reka-ui'

import { type Toast, type ToastLevel, useToasts } from '@/composables/useToasts'
import { fr } from '@/i18n/fr'

const { toasts, dismiss } = useToasts()

const AUTO_CLOSE_MS = 5000

function autoCloses(toast: Toast) {
  return (toast.level === 'info' || toast.level === 'success') && !toast.persistent
}

function runAction(toast: Toast) {
  toast.action?.onClick()
  dismiss(toast.id)
}

// Full class strings, so Tailwind sees them.
const LOOK: Record<ToastLevel, { box: string; iconColor: string; icon: typeof IconInfo }> = {
  info: {
    box: 'border-theme-info bg-[color-mix(in_oklab,var(--theme-info)_10%,var(--background))]',
    iconColor: 'text-theme-info',
    icon: IconInfo,
  },
  success: {
    box: 'border-theme-success bg-[color-mix(in_oklab,var(--theme-success)_10%,var(--background))]',
    iconColor: 'text-theme-success',
    icon: IconCircleCheck,
  },
  warning: {
    box: 'border-theme-warning bg-[color-mix(in_oklab,var(--theme-warning)_10%,var(--background))]',
    iconColor: 'text-theme-warning',
    icon: IconTriangleAlert,
  },
  error: {
    box: 'border-theme-error bg-[color-mix(in_oklab,var(--theme-error)_10%,var(--background))]',
    iconColor: 'text-theme-error',
    icon: IconCircleX,
  },
}
</script>

<template>
  <ToastProvider :swipe-threshold="Infinity">
    <ToastRoot
      v-for="toast in toasts"
      :key="toast.id"
      :open="true"
      :duration="autoCloses(toast) ? AUTO_CLOSE_MS : Infinity"
      :role="toast.level === 'info' || toast.level === 'success' ? 'status' : 'alert'"
      :data-level="toast.level"
      data-testid="toast"
      :class="[
        'text-foreground flex items-start gap-3 rounded-lg border p-3',
        LOOK[toast.level].box,
      ]"
      @update:open="(open: boolean) => !open && dismiss(toast.id)"
    >
      <component
        :is="LOOK[toast.level].icon"
        :class="['mt-0.5 size-5 shrink-0', LOOK[toast.level].iconColor]"
        aria-hidden="true"
      />
      <ToastDescription class="flex-1 text-sm">
        {{ toast.message }}
        <a
          v-if="toast.link"
          :href="toast.link.href"
          target="_blank"
          rel="noopener"
          class="underline"
          >{{ toast.link.label }}</a
        >
      </ToastDescription>
      <button
        v-if="toast.action"
        type="button"
        class="shrink-0 text-sm underline"
        data-testid="toast-action"
        @click="runAction(toast)"
      >
        {{ toast.action.label }}
      </button>
      <ToastClose :aria-label="fr.toast.close" class="shrink-0">
        <IconX class="size-4" aria-hidden="true" />
      </ToastClose>
    </ToastRoot>
    <ToastViewport
      class="fixed right-4 bottom-4 left-4 z-50 m-0 flex list-none flex-col gap-2 p-0 sm:left-auto sm:w-96"
    />
  </ToastProvider>
</template>
