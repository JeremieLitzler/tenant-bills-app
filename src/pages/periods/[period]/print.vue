<script setup lang="ts">
import { useRoute } from 'vue-router'

import SettlementPrint from '@/components/periods/SettlementPrint.vue'

const route = useRoute('/periods/[period]/print')
</script>

<template>
  <SettlementPrint :period-id="route.params.period" />
</template>
