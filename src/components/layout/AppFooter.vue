<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { fr } from '@/i18n/fr'

// The github.com releases page sends no CORS header; the API endpoint of the same release does.
const LATEST_RELEASE_URL =
  'https://api.github.com/repos/JeremieLitzler/tenant-bills-app/releases/latest'

// "latest" stands in while the request is pending; a failed request removes the version.
const version = ref<string>(fr.shell.footer.latest)
const loading = ref(true)

onMounted(async () => {
  try {
    const response = await fetch(LATEST_RELEASE_URL)
    version.value = response.ok ? ((await response.json()).tag_name ?? '') : ''
  } catch {
    // Offline or rate limited: the footer simply shows no version.
    version.value = ''
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <footer
    data-testid="app-footer"
    class="text-muted-foreground flex flex-wrap items-center justify-center gap-x-2 border-t px-4 py-3 text-sm print:hidden"
  >
    <span v-if="version" data-testid="app-version" aria-live="polite" :aria-busy="loading">{{
      fr.shell.footer.version(version)
    }}</span>
    <span v-if="version" aria-hidden="true" data-testid="app-footer-separator">-</span>
    <span>
      {{ fr.shell.footer.poweredBy }}
      <a href="https://netlify.com/" class="underline">Netlify</a>
      {{ fr.shell.footer.and }}
      <a href="https://github.com/" class="underline">GitHub</a>.
    </span>
  </footer>
</template>
