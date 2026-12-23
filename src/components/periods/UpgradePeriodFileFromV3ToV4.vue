<script setup lang="ts">
// The v3 > v4 step of the /upgrade page (ADR 0013): online only, once the landlord confirmed that the
// other devices have nothing left to save (their queues cannot be seen from here).
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue'
import { Button } from '@/components/ui/button'
import { useOnline } from '@/composables/useOnline'
import { usePeriods } from '@/composables/usePeriods'
import { useToasts } from '@/composables/useToasts'
import { fr } from '@/i18n/fr'
import { UpgradeRefusedError } from '@/sync/upgradeToV4'

const { periodsToRename, renaming, renamePeriods } = usePeriods()
const { online } = useOnline()
const router = useRouter()
const { notify } = useToasts()
const confirmed = ref(false)

async function upgrade() {
  try {
    if ((await renamePeriods()) === 'pending') {
      notify({ level: 'warning', message: fr.upgrade.v4.pending })
      return
    }
  } catch (error) {
    notify(
      error instanceof UpgradeRefusedError && error.periodId
        ? { level: 'warning', message: fr.upgrade.v4.badFile(error.periodId) }
        : { level: 'error', message: fr.upgrade.v4.failed },
    )
    return
  }
  notify({ level: 'success', message: fr.upgrade.done })
  await router.push('/')
}
</script>

<template>
  <div class="flex flex-col items-start gap-4">
    <p data-testid="upgrade-v4-list">{{ fr.upgrade.v4.list(periodsToRename) }}</p>
    <div
      v-if="!online"
      role="status"
      class="border-theme-warning bg-theme-warning/10 text-foreground flex items-start gap-3 rounded-lg border p-3"
    >
      <IconTriangleAlert class="text-theme-warning mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>{{ fr.upgrade.v4.offline }}</p>
    </div>
    <label class="flex items-start gap-2">
      <input
        v-model="confirmed"
        type="checkbox"
        class="mt-1 size-4"
        data-testid="upgrade-v4-confirm"
      />
      <span>{{ fr.upgrade.v4.confirm }}</span>
    </label>
    <Button
      accent
      data-testid="upgrade-v4-button"
      :disabled="!online || !confirmed || renaming"
      @click="upgrade()"
      >{{ renaming ? fr.upgrade.v4.running : fr.upgrade.button }}</Button
    >
  </div>
</template>
