<script setup lang="ts">
import { fr } from '@/i18n/fr'
import PeriodList from '@/components/periods/PeriodList.vue'
</script>

<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6">
    <h1 class="text-2xl font-semibold">{{ fr.periods.title }}</h1>
    <PeriodList />
  </div>
</template>
