// The global toast stack: one-off events told to the landlord (#120). A singleton composable (docs/architecture.md, "State"); the composable that
// knows the event calls `notify`, `ToastStack` (mounted in AppShell) shows `toasts`.
import { computed, readonly, ref } from 'vue'

import { fr } from '@/i18n/fr'
import type { DataCause } from '@/sync/periodsApi'

export type ToastLevel = 'info' | 'success' | 'warning' | 'error'

export interface ToastInput {
  level: ToastLevel
  // Already translated, from src/i18n/fr.ts.
  message: string
  link?: { href: string; label: string }
  // A button that runs `onClick`; the toast closes after it.
  action?: { label: string; onClick: () => void }
  // Stays until closed or acted on, even at the info or success level (no 5 second timer).
  persistent?: boolean
}

export interface Toast extends ToastInput {
  id: number
}

export const MAX_VISIBLE_TOASTS = 3

// How long a good-news message stays: info and success toasts, and the green sync banner (#272).
export const AUTO_CLOSE_MS = 5000

// `dataCause` (a wrong repo or branch, #104) adds the line saying which Netlify variable to check.
export function misconfiguredToastFor(dataCause?: DataCause): ToastInput {
  return {
    level: 'error',
    message: dataCause
      ? `${fr.misconfigured.message} ${fr.misconfigured[dataCause]}`
      : fr.misconfigured.message,
    link: { href: 'https://app.netlify.com/', label: fr.misconfigured.netlifyLink },
  }
}

export const misconfiguredToast: ToastInput = misconfiguredToastFor()

// Oldest first, so the newest sits nearest the bottom corner. Those past the limit wait here.
const queue = ref<Toast[]>([])
let nextId = 1

// A message already waiting or on screen is not shown again, whatever its level.
function notify(input: ToastInput): void {
  if (queue.value.some((toast) => toast.message === input.message)) return
  queue.value.push({ ...input, id: nextId++ })
}

function dismiss(id: number): void {
  queue.value = queue.value.filter((toast) => toast.id !== id)
}

export function useToasts() {
  return {
    toasts: readonly(computed(() => queue.value.slice(0, MAX_VISIBLE_TOASTS))),
    notify,
    dismiss,
  }
}
