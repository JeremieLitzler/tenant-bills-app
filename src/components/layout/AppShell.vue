<script setup lang="ts">
import { watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import ToastStack from '@/components/ToastStack.vue'
import SyncBadge from '@/components/layout/SyncBadge.vue'
import InstallPrompt from '@/components/layout/InstallPrompt.vue'
import UpdatePrompt from '@/components/layout/UpdatePrompt.vue'
import { useSession } from '@/composables/useSession'
import { fr } from '@/i18n/fr'

const session = useSession()
const route = useRoute()
const router = useRouter()

// When the session ends (a 401 or sign-out), re-run the current route so the global guard
// redirects to the sign-in page. `force` is needed: navigating to the current location is
// otherwise dropped as a duplicate and the guard never runs.
watch(session.isSignedIn, (signedIn) => {
  if (!signedIn) {
    void router.replace({ path: route.path, query: route.query, hash: route.hash, force: true })
  }
})
</script>

<template>
  <div data-testid="app-shell" class="flex min-h-screen flex-col">
    <header class="flex items-center justify-between border-b px-4 py-3">
      <RouterLink to="/" class="font-semibold" data-testid="app-name">{{
        fr.shell.appName
      }}</RouterLink>
      <p v-if="session.isSignedIn.value" class="flex items-center gap-3 text-sm">
        <span data-testid="session-login">{{ session.login.value }}</span>
        <button type="button" class="underline" @click="session.signOut()">
          {{ fr.shell.signOut }}
        </button>
      </p>
    </header>
    <UpdatePrompt />
    <InstallPrompt />
    <main class="flex-1 px-4 py-6">
      <SyncBadge v-if="session.isSignedIn.value" />
      <slot />
    </main>
    <ToastStack />
  </div>
</template>
