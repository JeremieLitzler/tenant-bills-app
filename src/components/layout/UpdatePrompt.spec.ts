import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

// The plugin's Vue registration helper, mocked: the test drives `needRefresh` and watches
// `updateServiceWorker`.
const needRefresh = ref(false)
const updateServiceWorker = vi.fn()
vi.mock('virtual:pwa-register/vue', () => ({
  useRegisterSW: () => ({ needRefresh, offlineReady: ref(false), updateServiceWorker }),
}))

async function mountShellParts() {
  vi.resetModules()
  const { default: UpdatePrompt } = await import('./UpdatePrompt.vue')
  const { default: ToastStack } = await import('@/components/ToastStack.vue')
  return mount(defineComponent({ render: () => [h(UpdatePrompt), h(ToastStack)] }), {
    attachTo: document.body,
  })
}

beforeEach(() => {
  needRefresh.value = false
  updateServiceWorker.mockReset()
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('UpdatePrompt', () => {
  it('is hidden when no new version is waiting', async () => {
    await mountShellParts()
    await nextTick()
    expect(document.body.textContent).not.toContain('Nouvelle version disponible')
  })

  it('shows "Nouvelle version disponible" with "Recharger" once a new version is waiting', async () => {
    await mountShellParts()
    needRefresh.value = true
    await nextTick()
    await nextTick()

    expect(document.body.textContent).toContain('Nouvelle version disponible')
    expect(document.querySelector('[data-testid="toast-action"]')?.textContent).toContain(
      'Recharger',
    )
  })

  it('does not apply the version by itself, not even after the info timer', async () => {
    vi.useFakeTimers()
    await mountShellParts()
    needRefresh.value = true
    await nextTick()
    await vi.advanceTimersByTimeAsync(10_000)

    expect(updateServiceWorker).not.toHaveBeenCalled()
    expect(document.querySelector('[data-testid="toast-action"]')).not.toBeNull()
  })

  it('applies the waiting version when "Recharger" is clicked', async () => {
    await mountShellParts()
    needRefresh.value = true
    await nextTick()
    await nextTick()

    document.querySelector<HTMLButtonElement>('[data-testid="toast-action"]')!.click()

    expect(updateServiceWorker).toHaveBeenCalledOnce()
    expect(updateServiceWorker).toHaveBeenCalledWith(true)
  })
})
