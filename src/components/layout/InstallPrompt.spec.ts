import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

async function mountShellParts() {
  vi.resetModules()
  const { default: InstallPrompt } = await import('./InstallPrompt.vue')
  const { default: ToastStack } = await import('@/components/ToastStack.vue')
  return mount(defineComponent({ render: () => [h(InstallPrompt), h(ToastStack)] }), {
    attachTo: document.body,
  })
}

// The event Chromium fires when the app can be installed.
function fireInstallable() {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
  })
  window.dispatchEvent(event)
  return event
}

function stubStandalone(standalone: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: standalone }))
}

async function flush() {
  await nextTick()
  await nextTick()
}

beforeEach(() => {
  document.cookie = 'gh_login=landlord'
  localStorage.clear()
  stubStandalone(false)
})
afterEach(() => {
  document.cookie = 'gh_login=; max-age=0'
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('InstallPrompt', () => {
  it('shows "Installer" when the browser says the app can be installed', async () => {
    await mountShellParts()
    fireInstallable()
    await flush()

    expect(document.body.textContent).toContain("Installez l'application")
    expect(document.querySelector('[data-testid="toast-action"]')?.textContent).toContain(
      'Installer',
    )
  })

  it('shows nothing while signed out, as on the sign-in page', async () => {
    document.cookie = 'gh_login=; max-age=0'
    await mountShellParts()
    fireInstallable()
    await flush()

    expect(document.body.textContent).not.toContain("Installez l'application")
  })

  it('keeps the browser mini-infobar away', async () => {
    await mountShellParts()
    expect(fireInstallable().defaultPrevented).toBe(true)
  })

  it('stays until closed, even after the info timer', async () => {
    vi.useFakeTimers()
    await mountShellParts()
    fireInstallable()
    await flush()
    await vi.advanceTimersByTimeAsync(10_000)
    vi.useRealTimers()

    expect(document.body.textContent).toContain("Installez l'application")
  })

  it('shows nothing when the app already runs in standalone display', async () => {
    stubStandalone(true)
    await mountShellParts()
    fireInstallable()
    await flush()

    expect(document.body.textContent).not.toContain("Installez l'application")
  })

  it('opens the browser dialog when "Installer" is clicked', async () => {
    await mountShellParts()
    const event = fireInstallable()
    await flush()

    document.querySelector<HTMLButtonElement>('[data-testid="toast-action"]')!.click()

    expect(event.prompt).toHaveBeenCalledOnce()
  })

  it('does not show again on the next visit once closed', async () => {
    await mountShellParts()
    fireInstallable()
    await flush()
    document.querySelector<HTMLButtonElement>('button[aria-label="Fermer"]')!.click()
    await flush()
    document.body.innerHTML = ''

    await mountShellParts()
    fireInstallable()
    await flush()

    expect(document.body.textContent).not.toContain("Installez l'application")
  })

  it('tells the landlord when the browser refuses to read or write the storage', async () => {
    const refuse = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse })
    await mountShellParts()
    fireInstallable()
    await flush()
    expect(document.body.textContent).toContain(
      'Votre navigateur ne permet pas de stockage temporaire',
    )
    expect(document.body.textContent).toContain("Installez l'application")

    document.querySelector<HTMLButtonElement>('[data-testid="toast-action"]')!.click()
    await flush()
    expect(document.querySelectorAll('[data-level="warning"]')).toHaveLength(1)
  })

  it('does not show again after the browser dialog was declined', async () => {
    await mountShellParts()
    fireInstallable()
    await flush()
    document.querySelector<HTMLButtonElement>('[data-testid="toast-action"]')!.click()
    await flush()
    document.body.innerHTML = ''

    await mountShellParts()
    fireInstallable()
    await flush()

    expect(document.body.textContent).not.toContain("Installez l'application")
  })

  it('swaps the offer for a success toast when the app is installed, whatever the route', async () => {
    await mountShellParts()
    fireInstallable()
    await flush()

    window.dispatchEvent(new Event('appinstalled'))
    await flush()

    expect(document.body.textContent).not.toContain("Installez l'application")
    expect(document.body.textContent).toContain("L'application est installée.")
    expect(document.querySelector('[data-level="success"]')).not.toBeNull()
  })

  it('shows the success toast even when the offer was closed earlier', async () => {
    localStorage.setItem('install-prompt-dismissed', '1')
    await mountShellParts()

    window.dispatchEvent(new Event('appinstalled'))
    await flush()

    expect(document.body.textContent).toContain("L'application est installée.")
  })
})
