import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ProvisionalWarning from './ProvisionalWarning.vue'

const tooltip = (w: ReturnType<typeof mount>) => w.find('[data-testid="provisional-tooltip"]')

describe('ProvisionalWarning', () => {
  afterEach(() => vi.restoreAllMocks())

  it('opens on focus, closes on a second click and on a click outside', async () => {
    const w = mount(ProvisionalWarning, { attachTo: document.body })
    const icon = w.get('[data-testid="provisional-warning"]')
    expect(icon.element.tagName).toBe('BUTTON')
    await icon.trigger('focus')
    expect(tooltip(w).exists()).toBe(true)
    await icon.trigger('click') // a mouse click follows the focus: stays open
    expect(tooltip(w).exists()).toBe(true)
    await icon.trigger('click') // a second tap closes
    expect(tooltip(w).exists()).toBe(false)
    await icon.trigger('click')
    expect(tooltip(w).exists()).toBe(true)
    document.body.click()
    await w.vm.$nextTick()
    expect(tooltip(w).exists()).toBe(false)
    w.unmount()
  })

  it('opens on mouse hover and closes on hover out, ignoring touch pointers', async () => {
    const w = mount(ProvisionalWarning, { attachTo: document.body })
    const icon = w.get('[data-testid="provisional-warning"]')
    await icon.trigger('pointerenter', { pointerType: 'touch' })
    expect(tooltip(w).exists()).toBe(false)
    await icon.trigger('pointerenter', { pointerType: 'mouse' })
    expect(tooltip(w).exists()).toBe(true)
    await icon.trigger('click') // the click after a hover keeps it open
    expect(tooltip(w).exists()).toBe(true)
    await icon.trigger('pointerleave', { pointerType: 'mouse' })
    expect(tooltip(w).exists()).toBe(false)
    w.unmount()
  })

  it('slides the tooltip back inside the viewport', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: -100,
      right: 156,
    } as DOMRect)
    const w = mount(ProvisionalWarning, { attachTo: document.body })
    await w.get('[data-testid="provisional-warning"]').trigger('focus')
    await flushPromises()
    expect(tooltip(w).attributes('style')).toContain('translateX(108px)') // 8px margin
    w.unmount()
  })

  it('slides the tooltip back from the right edge', async () => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(360)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 200,
      right: 456,
    } as DOMRect)
    const w = mount(ProvisionalWarning, { attachTo: document.body })
    await w.get('[data-testid="provisional-warning"]').trigger('focus')
    await flushPromises()
    expect(tooltip(w).attributes('style')).toContain('translateX(-104px)')
    w.unmount()
  })

  it('closes on window resize', async () => {
    const w = mount(ProvisionalWarning, { attachTo: document.body })
    await w.get('[data-testid="provisional-warning"]').trigger('focus')
    window.dispatchEvent(new Event('resize'))
    await flushPromises()
    expect(tooltip(w).exists()).toBe(false)
    w.unmount()
  })
})
