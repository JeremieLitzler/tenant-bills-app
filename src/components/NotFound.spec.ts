import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import NotFound from './NotFound.vue'

function mountNotFound(props: { message: string; backTo: string; backLabel: string }) {
  const router = createRouter({ history: createMemoryHistory(), routes: [] })
  return mount(NotFound, { props, global: { plugins: [router] } })
}

describe('NotFound', () => {
  it('shows the message and a link back to the given path', () => {
    const wrapper = mountNotFound({
      message: 'La période 2031-2032 est introuvable.',
      backTo: '/',
      backLabel: 'Retour à la liste des périodes',
    })

    expect(wrapper.find('[data-testid="not-found-message"]').text()).toBe(
      'La période 2031-2032 est introuvable.',
    )
    const link = wrapper.find('a[data-testid="not-found-back"]')
    expect(link.text()).toBe('Retour à la liste des périodes')
    expect(link.attributes('href')).toBe('/')
  })

  it('links to another path when asked', () => {
    const wrapper = mountNotFound({
      message: 'Ce mois ne fait pas partie de la période.',
      backTo: '/periods/2026-2027',
      backLabel: 'Retour à la période',
    })

    expect(wrapper.find('a[data-testid="not-found-back"]').attributes('href')).toBe(
      '/periods/2026-2027',
    )
  })
})
