<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { fr } from '@/i18n/fr'

// The github.com releases page sends no CORS header; the API endpoint of the same release does.
const LATEST_RELEASE_URL =
  'https://api.github.com/repos/JeremieLitzler/tenant-bills-app/releases/latest'

const version = ref('')

onMounted(async () => {
  try {
    const response = await fetch(LATEST_RELEASE_URL)
    if (response.ok) version.value = (await response.json()).tag_name ?? ''
  } catch {
    // Offline or rate limited: the footer simply shows no version.
  }
})
</script>

<template>
  <footer
    data-testid="app-footer"
    class="text-muted-foreground flex flex-wrap items-center justify-center gap-x-2 border-t px-4 py-3 text-sm print:hidden"
  >
    <span v-if="version" data-testid="app-version">{{ fr.shell.version(version) }}</span>
    <span>
      {{ fr.shell.poweredBy }}
      <a href="https://netlify.com/" class="underline">Netlify</a>
      {{ fr.shell.and }}
      <a href="https://github.com/" class="underline">GitHub</a>.
    </span>
  </footer>
</template>
