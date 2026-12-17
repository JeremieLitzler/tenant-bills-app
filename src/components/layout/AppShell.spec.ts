import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

async function mountShell(path: string) {
  vi.resetModules()
  document.cookie = 'gh_login=JeremieLitzler; Path=/'
  const { default: router } = await import('@/router')
  const { useSession } = await import('@/composables/useSession')
  const { default: AppShell } = await import('./AppShell.vue')
  await router.push(path)
  const wrapper = mount(AppShell, { global: { plugins: [router] } })
  return { wrapper, router, session: useSession() }
}

// The footer fetches the latest release version on mount: keep the specs off the network.
beforeEach(() =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({})),
  ),
)

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  document.cookie = 'gh_login=; Path=/; Max-Age=0'
})

describe('AppShell, theme toggle', () => {
  it('cycles the theme from the header', async () => {
    const { wrapper } = await mountShell('/')
    const toggle = wrapper.get('[data-testid="theme-mode-toggle"]')

    expect(toggle.attributes('aria-label')).toContain('système')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-label')).toContain('clair')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-label')).toContain('sombre')
  })
})

describe('AppShell, printing', () => {
  it('hides everything but the page content when printing', async () => {
    const { wrapper } = await mountShell('/')
    const [header, prompts, main, toasts] = Array.from((wrapper.element as Element).children)
    expect(header.tagName).toBe('HEADER')
    expect(main.tagName).toBe('MAIN')
    // header, the update and install prompts, and the toasts are hidden; the sync badge too
    for (const element of [header, prompts, toasts]) {
      expect(element.classList.contains('print:hidden')).toBe(true)
    }
    expect(main.classList.contains('print:p-0')).toBe(true)
    expect(wrapper.get('[data-testid="sync-region"]').classes()).toContain('print:hidden')
  })
})

describe('AppShell, session end', () => {
  it('shows the login and the sign-out button while signed in', async () => {
    const { wrapper } = await mountShell('/')

    expect(wrapper.get('[data-testid="session-login"]').text()).toBe('JeremieLitzler')
    expect(wrapper.get('button').text()).toContain('Se déconnecter')
  })

  it('sends the visitor to the sign-in page, remembering the current path, when the session expires', async () => {
    const { router, session } = await mountShell('/')

    session.expire()

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/sign-in'))
    expect(router.currentRoute.value.query.redirect).toBe('/')
  })

  it('"Se déconnecter" ends on the sign-in page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ success: true })),
    )
    const { wrapper, router } = await mountShell('/')

    await wrapper.get('button').trigger('click')

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/sign-in'))
  })

  it('puts the sync badge in main, not in the header', async () => {
    const { wrapper } = await mountShell('/')

    expect(wrapper.find('main [data-testid="sync-badge"]').exists()).toBe(true)
    expect(wrapper.find('header [data-testid="sync-badge"]').exists()).toBe(false)
  })

  it('hides the sync badge once the visitor is signed out', async () => {
    const { wrapper, session } = await mountShell('/')

    session.expire()
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-testid="sync-badge"]').exists()).toBe(false)
  })

  it('links the app name to the home page', async () => {
    const { wrapper } = await mountShell('/')
    expect(wrapper.get('[data-testid="app-name"]').attributes('href')).toBe('/')
  })

  it('puts the app icon left of the app name, named for screen readers on mobile', async () => {
    const { wrapper } = await mountShell('/')
    const link = wrapper.get('[data-testid="app-name"]')

    expect(link.find('img').exists()).toBe(true)
    expect(link.text()).toBe('Factures Locataire Simplifiées')
    expect(link.attributes('aria-label')).toBe('Factures Locataire Simplifiées')
  })

  it('keeps "Se déconnecter" reachable by name when only its icon shows on mobile', async () => {
    const { wrapper } = await mountShell('/')
    expect(wrapper.get('button').attributes('aria-label')).toBe('Se déconnecter')
  })
})
