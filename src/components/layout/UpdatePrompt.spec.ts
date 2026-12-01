import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

// The plugin's Vue registration helper, mocked: the test drives `needRefresh` and watches
// `updateServiceWorker`.
const needRefresh = ref(false)
const updateServiceWorker = vi.fn()
vi.mock('virtual:pwa-register/vue', () => ({
  useRegisterSW: () => ({ needRefresh, offlineReady: ref(false), updateServiceWorker }),
}))

import UpdatePrompt from './UpdatePrompt.vue'

beforeEach(() => {
  needRefresh.value = false
  updateServiceWorker.mockClear()
})

describe('UpdatePrompt', () => {
  it('is hidden when no new version is waiting', () => {
    const wrapper = mount(UpdatePrompt)
    expect(wrapper.find('[data-testid="update-prompt"]').exists()).toBe(false)
  })

  it('shows "Nouvelle version disponible" once a new version is waiting', async () => {
    const wrapper = mount(UpdatePrompt)
    needRefresh.value = true
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="update-prompt"]').text()).toContain(
      'Nouvelle version disponible',
    )
  })

  it('applies the waiting version only when "Recharger" is clicked', async () => {
    needRefresh.value = true
    const wrapper = mount(UpdatePrompt)
    expect(updateServiceWorker).not.toHaveBeenCalled()

    await wrapper.get('button').trigger('click')

    expect(updateServiceWorker).toHaveBeenCalledOnce()
    expect(updateServiceWorker).toHaveBeenCalledWith(true)
  })
})
