<script setup lang="ts">
// Matches every path no other page does. Not `meta.public`: a signed-out visitor signs in first.
import NotFound from '@/components/NotFound.vue'
import { fr } from '@/i18n/fr'
</script>

<template>
  <NotFound :message="fr.notFound.page" back-to="/" :back-label="fr.notFound.backToPeriods" />
</template>
