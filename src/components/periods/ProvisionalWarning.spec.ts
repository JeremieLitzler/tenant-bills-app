import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ProvisionalWarning from './ProvisionalWarning.vue'

const mountControlled = () => {
  const w = mount(ProvisionalWarning, {
    attachTo: document.body,
    props: { open: false, 'onUpdate:open': (v: boolean) => w.setProps({ open: v }) },
  })
  return w
}
const isOpen = (w: ReturnType<typeof mount>) => (w.props() as { open: boolean }).open

describe('ProvisionalWarning', () => {
  it('opens on focus, closes on a second click and on a click outside', async () => {
    const w = mountControlled()
    const icon = w.get('[data-testid="provisional-warning"]')
    expect(icon.element.tagName).toBe('BUTTON')
    await icon.trigger('focus')
    expect(isOpen(w)).toBe(true)
    await icon.trigger('click') // a mouse click follows the focus: stays open
    expect(isOpen(w)).toBe(true)
    await icon.trigger('click') // a second tap closes
    expect(isOpen(w)).toBe(false)
    await icon.trigger('click')
    expect(isOpen(w)).toBe(true)
    document.body.click()
    await w.vm.$nextTick()
    expect(isOpen(w)).toBe(false)
    w.unmount()
  })

  it('opens on mouse hover and closes on hover out, ignoring touch pointers', async () => {
    const w = mountControlled()
    const icon = w.get('[data-testid="provisional-warning"]')
    await icon.trigger('pointerenter', { pointerType: 'touch' })
    expect(isOpen(w)).toBe(false)
    await icon.trigger('pointerenter', { pointerType: 'mouse' })
    expect(isOpen(w)).toBe(true)
    await icon.trigger('click') // the click after a hover keeps it open
    expect(isOpen(w)).toBe(true)
    await icon.trigger('pointerleave', { pointerType: 'mouse' })
    expect(isOpen(w)).toBe(false)
    w.unmount()
  })
})
