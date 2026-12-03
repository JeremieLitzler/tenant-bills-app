<script setup lang="ts">
import { watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import appIcon from '@/assets/app-icon.svg'
import { Button } from '@/components/ui/button'
import IconLogout from '@/components/icons/IconLogout.vue'
import IconMonitor from '@/components/icons/IconMonitor.vue'
import IconMoon from '@/components/icons/IconMoon.vue'
import IconSun from '@/components/icons/IconSun.vue'
import ToastStack from '@/components/ToastStack.vue'
import SyncBadge from '@/components/layout/SyncBadge.vue'
import InstallPrompt from '@/components/layout/InstallPrompt.vue'
import UpdatePrompt from '@/components/layout/UpdatePrompt.vue'
import { useSession } from '@/composables/useSession'
import { useTheme } from '@/composables/useTheme'
import { fr } from '@/i18n/fr'

const session = useSession()
const theme = useTheme()
const themeIcons = { system: IconMonitor, light: IconSun, dark: IconMoon }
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
      <RouterLink
        to="/"
        class="flex items-center gap-2 font-semibold"
        data-testid="app-name"
        :aria-label="fr.shell.appName"
      >
        <img :src="appIcon" alt="" class="size-6" />
        <span class="hidden sm:inline">{{ fr.shell.appName }}</span>
      </RouterLink>
      <div class="flex items-center gap-3">
        <p v-if="session.isSignedIn.value" class="flex items-center gap-3 text-sm">
          <span data-testid="session-login">{{ session.login.value }}</span>
          <span class="hidden sm:inline" aria-hidden="true">|</span>
          <button
            type="button"
            class="flex items-center gap-1"
            :aria-label="fr.shell.signOut"
            @click="session.signOut()"
          >
            <IconLogout class="size-5 sm:hidden" />
            <span class="hidden underline sm:inline">{{ fr.shell.signOut }}</span>
          </button>
        </p>
        <Button
          type="button"
          data-testid="theme-toggle"
          :aria-label="fr.shell.theme[theme.mode.value]"
          @click="theme.cycle()"
        >
          <component :is="themeIcons[theme.mode.value]" class="size-5" />
        </Button>
      </div>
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
