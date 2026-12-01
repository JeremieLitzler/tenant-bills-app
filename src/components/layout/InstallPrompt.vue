<script setup lang="ts">
// Offers to install the app, as a persistent info toast with an "Installer" button, then confirms
// with a success toast. Chromium-based browsers only: iOS Safari never fires `beforeinstallprompt`.
// Closing the offer, or declining the browser dialog, is remembered so it never comes back.
// The event is kept from the first page, but the offer shows only once signed in. Renders nothing itself.
import { onBeforeUnmount, onMounted, watch } from 'vue'

import { useSession } from '@/composables/useSession'
import { useToasts } from '@/composables/useToasts'
import { fr } from '@/i18n/fr'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
}

const DISMISSED_KEY = 'install-prompt-dismissed'

const { toasts, notify, dismiss } = useToasts()
const { isSignedIn } = useSession()
let installEvent: BeforeInstallPromptEvent | undefined

// The browser can refuse storage (private window, blocked site data): say so instead of failing silently.
function storageFailed() {
  notify({ level: 'warning', message: fr.installApp.storageUnavailable })
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) !== null
  } catch {
    storageFailed()
    return false
  }
}

function rememberDismissed() {
  try {
    localStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    storageFailed()
  }
}

function offerShown() {
  return toasts.value.find((toast) => toast.message === fr.installApp.message)
}

function offer() {
  if (!installEvent || !isSignedIn.value) return
  if (window.matchMedia('(display-mode: standalone)').matches) return
  if (wasDismissed()) return
  notify({
    level: 'info',
    message: fr.installApp.message,
    persistent: true,
    action: { label: fr.installApp.install, onClick: () => void installEvent?.prompt() },
  })
}

function onInstallable(event: Event) {
  event.preventDefault() // the browser's own mini-infobar stays away
  installEvent = event as BeforeInstallPromptEvent
  offer()
}

function onInstalled() {
  const offer = offerShown()
  if (offer) dismiss(offer.id)
  notify({ level: 'success', message: fr.installApp.installed })
}

watch(isSignedIn, offer)

// The offer leaving the screen, by its close button or by "Installer", means it was dealt with.
watch(offerShown, (offer, wasShown) => {
  if (wasShown && !offer) rememberDismissed()
})

onMounted(() => {
  window.addEventListener('beforeinstallprompt', onInstallable)
  window.addEventListener('appinstalled', onInstalled)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', onInstallable)
  window.removeEventListener('appinstalled', onInstalled)
})
</script>

<template><span hidden /></template>
