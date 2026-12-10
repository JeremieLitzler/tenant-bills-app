<script setup lang="ts">
// The v2 > v3 step of the /upgrade page (ADR 0013): reads this device's estimate copies, queues one
// upgrade patch per open schema v2 period, then opens the home page with a success toast.
import { useRouter } from 'vue-router'

import { Button } from '@/components/ui/button'
import { usePeriods } from '@/composables/usePeriods'
import { useToasts } from '@/composables/useToasts'
import type { EstimateCopies } from '@/domain/upgradePeriodFile'
import { fr } from '@/i18n/fr'
import { readEstimate } from '@/sync/estimateCopies'

const { periodsToUpgrade, upgradePeriods } = usePeriods()
const router = useRouter()
const { notify } = useToasts()

async function upgrade() {
  const copies: Record<string, EstimateCopies> = {}
  for (const { id, estimatedMonths } of periodsToUpgrade.value) {
    copies[id] = {}
    for (const month of estimatedMonths) copies[id][month] = await readEstimate(id, month)
  }
  await upgradePeriods(copies)
  notify({ level: 'success', message: fr.upgrade.done })
  await router.push('/')
}
</script>

<template>
  <div class="flex flex-col items-start gap-4">
    <p data-testid="upgrade-list">{{ fr.upgrade.list(periodsToUpgrade.map((p) => p.id)) }}</p>
    <Button accent data-testid="upgrade-button" @click="upgrade()">{{ fr.upgrade.button }}</Button>
  </div>
</template>
