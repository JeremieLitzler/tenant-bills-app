import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RouterView } from 'vue-router'

async function loadRouter(signedInAs?: string) {
  vi.resetModules()
  document.cookie = signedInAs ? `gh_login=${signedInAs}; Path=/` : 'gh_login=; Path=/; Max-Age=0'
  return (await import('./index')).default
}

beforeEach(() => {
  document.cookie = 'gh_login=; Path=/; Max-Age=0'
})

describe('route guard', () => {
  it('redirects /periods to the home page, which lists the periods', async () => {
    const router = await loadRouter('JeremieLitzler')

    await router.push('/periods')

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('sends a signed-out visitor to the sign-in page, remembering the asked path', async () => {
    const router = await loadRouter()

    await router.push('/')

    expect(router.currentRoute.value.path).toBe('/sign-in')
    expect(router.currentRoute.value.query.redirect).toBe('/')
  })

  it('lets a signed-in visitor through', async () => {
    const router = await loadRouter('JeremieLitzler')

    await router.push('/')

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('shows the sign-in page to a signed-out visitor', async () => {
    const router = await loadRouter()

    await router.push('/sign-in?error=not-allowed')

    expect(router.currentRoute.value.path).toBe('/sign-in')
  })

  it('sends a signed-in visitor away from the sign-in page, to the asked path or home', async () => {
    const router = await loadRouter('JeremieLitzler')

    await router.push('/sign-in?redirect=%2Fperiods%2F2026-2027')
    expect(router.currentRoute.value.fullPath).toBe('/periods/2026-2027')

    await router.push('/sign-in')
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('ignores a redirect that is not a path of this site', async () => {
    const router = await loadRouter('JeremieLitzler')

    await router.push('/sign-in?redirect=%2F%2Fevil.example')

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('keeps showing the sign-in page when it has an error, even if signed in', async () => {
    const router = await loadRouter('JeremieLitzler')

    await router.push('/sign-in?error=failed')

    expect(router.currentRoute.value.path).toBe('/sign-in')
  })
})

describe('unknown path', () => {
  it('shows the not-found page, with a link to the period list, to a signed-in visitor', async () => {
    const router = await loadRouter('JeremieLitzler')
    const wrapper = mount(RouterView, { global: { plugins: [router] } })

    await router.push('/foo')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/foo')
    expect(wrapper.find('[data-testid="not-found-message"]').text()).toBe('Page introuvable.')
    const link = wrapper.find('a[data-testid="not-found-back"]')
    expect(link.text()).toBe('Retour à la liste des périodes')
    expect(link.attributes('href')).toBe('/')
  })

  it('shows it for a nested unknown path too', async () => {
    const router = await loadRouter('JeremieLitzler')
    const wrapper = mount(RouterView, { global: { plugins: [router] } })

    await router.push('/periods/2026-2027/months/2026-09/nothing')
    await flushPromises()

    expect(wrapper.find('[data-testid="not-found-back"]').exists()).toBe(true)
  })

  it('sends a signed-out visitor to sign-in first, remembering the path', async () => {
    const router = await loadRouter()

    await router.push('/foo')

    expect(router.currentRoute.value.path).toBe('/sign-in')
    expect(router.currentRoute.value.query.redirect).toBe('/foo')
  })
})
