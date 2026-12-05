<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { Button } from '@/components/ui/button'
import { misconfiguredToast, useToasts } from '@/composables/useToasts'
import { useSession } from '@/composables/useSession'
import { fr } from '@/i18n/fr'
import { safeRedirect } from '@/lib/safeRedirect'

definePage({ meta: { public: true } })

const route = useRoute()
const router = useRouter()
const session = useSession()

const redirect = computed(() => safeRedirect(route.query.redirect))

// A failed sign-in comes back to this page through a full reload, which resets `pending`; only
// the back/forward cache restores the page as it was left, so `pageshow` resets it there.
const pending = ref(false)
function signIn() {
  pending.value = true
  session.signIn(redirect.value)
}
function resetWhenRestored(event: PageTransitionEvent) {
  if (event.persisted) pending.value = false
}
onMounted(() => window.addEventListener('pageshow', resetWhenRestored))
onUnmounted(() => window.removeEventListener('pageshow', resetWhenRestored))

// The error of a failed sign-in, told once by a toast; `error` then leaves the URL so a reload
// does not tell it again.
onMounted(() => {
  const { error, ...query } = route.query
  if (error === undefined) return
  if (error === 'misconfigured') useToasts().notify(misconfiguredToast)
  else if (typeof error === 'string' && error in fr.signIn.errors)
    useToasts().notify({
      level: 'error',
      message: fr.signIn.errors[error as keyof typeof fr.signIn.errors],
    })
  void router.replace({ query })
})
</script>

<template>
  <section class="mx-auto flex max-w-sm flex-col gap-4">
    <h1 class="text-center text-2xl font-semibold">{{ fr.signIn.title }}</h1>
    <Button :disabled="pending" @click="signIn">
      {{ pending ? fr.signIn.buttonPending : fr.signIn.button }}
    </Button>
  </section>
</template>
