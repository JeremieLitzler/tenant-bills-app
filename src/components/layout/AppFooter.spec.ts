import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import AppFooter from './AppFooter.vue'

afterEach(() => vi.unstubAllGlobals())

async function mountFooter(fetchStub: () => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(fetchStub))
  const wrapper = mount(AppFooter)
  await flushPromises()
  return wrapper
}

describe('AppFooter', () => {
  it('shows the latest release version and the credits', async () => {
    const wrapper = await mountFooter(async () => Response.json({ tag_name: 'v1.1.0' }))

    expect(wrapper.get('[data-testid="app-version"]').text()).toContain('v1.1.0')
    expect(wrapper.get('a[href="https://netlify.com/"]').text()).toBe('Netlify')
    expect(wrapper.get('a[href="https://github.com/"]').text()).toBe('GitHub')
  })

  it('shows only the credits when the version cannot be fetched', async () => {
    const wrapper = await mountFooter(async () => {
      throw new TypeError('offline')
    })

    expect(wrapper.find('[data-testid="app-version"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Netlify')
  })

  it('shows only the credits when GitHub answers without a version', async () => {
    const wrapper = await mountFooter(async () => new Response('{}', { status: 404 }))

    expect(wrapper.find('[data-testid="app-version"]').exists()).toBe(false)
  })
})
