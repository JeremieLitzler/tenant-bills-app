import { beforeEach, describe, expect, it, vi } from 'vitest'

async function load(osDark = false) {
  vi.resetModules()
  vi.stubGlobal('matchMedia', () => ({ matches: osDark }))
  return (await import('./useTheme')).useTheme()
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

describe('useTheme', () => {
  it('cycles system > light > dark > system, storing the forced choices', async () => {
    const theme = await load()

    expect(theme.mode.value).toBe('system')
    theme.cycle()
    expect([theme.mode.value, localStorage.getItem('theme')]).toEqual(['light', 'light'])
    theme.cycle()
    expect([theme.mode.value, localStorage.getItem('theme')]).toEqual(['dark', 'dark'])
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    theme.cycle()
    expect([theme.mode.value, localStorage.getItem('theme')]).toEqual(['system', null])
  })

  it('light beats a dark OS, and system goes back to the OS', async () => {
    const theme = await load(true)
    theme.cycle()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    theme.cycle()
    theme.cycle()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('restores a stored choice', async () => {
    localStorage.setItem('theme', 'dark')
    expect((await load()).mode.value).toBe('dark')
  })
})
