<script setup lang="ts">
// The v3 > v4 step of the /upgrade page (ADR 0013): online only, once the landlord confirmed that the
// other devices have nothing left to save (their queues cannot be seen from here).
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { Button } from '@/components/ui/button'
import { useOnline } from '@/composables/useOnline'
import { usePeriods } from '@/composables/usePeriods'
import { useToasts } from '@/composables/useToasts'
import WarningBox from '@/components/WarningBox.vue'
import { fr } from '@/i18n/fr'

const { periodsToRename, renaming, renamePeriods } = usePeriods()
const { online } = useOnline()
const router = useRouter()
const { notify } = useToasts()
const confirmed = ref(false)

async function upgrade() {
  try {
    const outcome = await renamePeriods()
    if (outcome !== 'done') {
      const message =
        outcome === 'pending'
          ? fr.upgrade.v4.pending
          : outcome.refused === 'mismatch'
            ? fr.upgrade.v4.mismatch(outcome.id)
            : outcome.refused === 'clash'
              ? fr.upgrade.v4.clash(outcome.id)
              : fr.upgrade.v4.badFile(outcome.id)
      notify({ level: 'warning', message })
      return
    }
  } catch {
    notify({ level: 'error', message: fr.upgrade.v4.failed })
    return
  }
  notify({ level: 'success', message: fr.upgrade.done })
  await router.push('/')
}
</script>

<template>
  <div class="flex flex-col items-start gap-4">
    <p data-testid="upgrade-v4-list">{{ fr.upgrade.v4.list(periodsToRename) }}</p>
    <WarningBox v-if="!online" role="status">
      <p>{{ fr.upgrade.v4.offline }}</p>
    </WarningBox>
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
