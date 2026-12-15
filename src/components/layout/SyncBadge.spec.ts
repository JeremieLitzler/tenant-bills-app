import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DrainError } from '@/sync/drainQueue'

const drainQueue = vi.fn<() => Promise<Map<string, string>>>()

async function mountBadge() {
  vi.resetModules()
  vi.doMock('@/sync/drainQueue', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/sync/drainQueue')>()),
    drainQueue,
  }))
  vi.doMock('@/sync/patchQueue', () => ({
    listPatches: async () => [],
    enqueuePatch: async () => {},
  }))
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const { default: SyncBadge } = await import('./SyncBadge.vue')
  const { setPendingCounts } = await import('@/composables/pendingPatches')
  const { useSaveQueue } = await import('@/composables/useSaveQueue')
  return { wrapper: mount(SyncBadge), setPendingCounts, queue: useSaveQueue() }
}

const text = (wrapper: ReturnType<typeof mount>, id: string) =>
  wrapper.get(`[data-testid="${id}"]`).text()

afterEach(() => {
  drainQueue.mockReset()
  vi.restoreAllMocks()
  vi.doUnmock('@/sync/drainQueue')
  vi.doUnmock('@/sync/patchQueue')
})

describe('SyncBadge', () => {
  it('says everything is saved at 0, on a green banner with no count', async () => {
    const { wrapper } = await mountBadge()

    expect(text(wrapper, 'sync-state')).toBe('Tout est enregistré')
    expect(text(wrapper, 'sync-detail')).toBe('Vos modifications sont sur GitHub.')
    expect(wrapper.get('[data-testid="sync-badge"]').classes()).toContain('bg-theme-success')
  })

  it('puts the pending count in the detail, in the right number', async () => {
    const { wrapper, setPendingCounts } = await mountBadge()

    setPendingCounts({ a: 1 })
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'sync-detail')).toBe(
      '1 modification en attente. Vos modifications sont sur GitHub.',
    )

    setPendingCounts({ a: 2, b: 1 })
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'sync-detail')).toContain('3 modifications en attente.')

    setPendingCounts({})
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'sync-detail')).toBe('Vos modifications sont sur GitHub.')
  })

  it('says offline, saving during a drain, and error after a failed one', async () => {
    const { wrapper, queue } = await mountBadge()

    window.dispatchEvent(new Event('offline'))
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'sync-state')).toBe('Hors ligne')
    expect(wrapper.get('[data-testid="sync-badge"]').classes()).toContain('bg-muted-foreground')
    expect(text(wrapper, 'sync-detail')).toContain('enregistrées dans votre navigateur')
    window.dispatchEvent(new Event('online'))
    await wrapper.vm.$nextTick()

    let finish: (written: Map<string, string>) => void = () => undefined
    drainQueue.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
    const draining = queue.drain()
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'sync-state')).toBe('Enregistrement…')
    finish(new Map())
    await draining
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'sync-state')).toBe('Tout est enregistré')

    drainQueue.mockRejectedValueOnce(new DrainError(new Error('500'), new Map()))
    await queue.drain()
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'sync-state')).toBe("Échec de l'enregistrement")
    expect(wrapper.get('[data-testid="sync-badge"]').classes()).toContain('bg-theme-error')
  })

  it('hides the green banner after 5 s and brings it back when the state changes', async () => {
    vi.useFakeTimers()
    try {
      const { wrapper, queue } = await mountBadge()
      const badge = () => wrapper.find('[data-testid="sync-badge"]')

      vi.advanceTimersByTime(4999)
      await wrapper.vm.$nextTick()
      expect(badge().exists()).toBe(true)
      vi.advanceTimersByTime(1)
      await wrapper.vm.$nextTick()
      expect(badge().exists()).toBe(false)

      drainQueue.mockRejectedValueOnce(new DrainError(new Error('500'), new Map()))
      await queue.drain()
      await wrapper.vm.$nextTick()
      vi.advanceTimersByTime(60_000)
      await wrapper.vm.$nextTick()
      expect(badge().exists()).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the offline banner past 5 s and times green again after a saving cycle', async () => {
    vi.useFakeTimers()
    try {
      const { wrapper, queue } = await mountBadge()
      const badge = () => wrapper.find('[data-testid="sync-badge"]')

      window.dispatchEvent(new Event('offline'))
      await wrapper.vm.$nextTick()
      vi.advanceTimersByTime(60_000)
      await wrapper.vm.$nextTick()
      expect(badge().exists()).toBe(true)
      window.dispatchEvent(new Event('online'))
      await wrapper.vm.$nextTick()

      let finish: (written: Map<string, string>) => void = () => undefined
      drainQueue.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
      const draining = queue.drain()
      await wrapper.vm.$nextTick()
      vi.advanceTimersByTime(60_000)
      await wrapper.vm.$nextTick()
      expect(badge().exists()).toBe(true)

      finish(new Map())
      await draining
      await wrapper.vm.$nextTick()
      vi.advanceTimersByTime(4999)
      await wrapper.vm.$nextTick()
      expect(badge().exists()).toBe(true)
      vi.advanceTimersByTime(1)
      await wrapper.vm.$nextTick()
      expect(badge().exists()).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps its live region in the DOM when the green bar hides', async () => {
    vi.useFakeTimers()
    try {
      const { wrapper } = await mountBadge()

      vi.advanceTimersByTime(5000)
      await wrapper.vm.$nextTick()
      expect(wrapper.find('[data-testid="sync-badge"]').exists()).toBe(false)
      expect(wrapper.find('[role="status"]').exists()).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it('is sticky, so it stays visible while scrolling', async () => {
    const { wrapper } = await mountBadge()

    expect(wrapper.get('[data-testid="sync-region"]').classes()).toContain('sticky')
  })
})
