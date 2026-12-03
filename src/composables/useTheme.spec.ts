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
    const themeMode = await load()

    expect(themeMode.mode.value).toBe('system')
    themeMode.cycle()
    expect([themeMode.mode.value, localStorage.getItem('themeMode')]).toEqual(['light', 'light'])
    themeMode.cycle()
    expect([themeMode.mode.value, localStorage.getItem('themeMode')]).toEqual(['dark', 'dark'])
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    themeMode.cycle()
    expect([themeMode.mode.value, localStorage.getItem('themeMode')]).toEqual(['system', null])
  })

  it('light beats a dark OS, and system goes back to the OS', async () => {
    const themeMode = await load(true)
    themeMode.cycle()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    themeMode.cycle()
    themeMode.cycle()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('still works when storage is blocked', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {},
    })
    const themeMode = await load()

    expect(themeMode.mode.value).toBe('system')
    themeMode.cycle()
    expect(themeMode.mode.value).toBe('light')
    vi.unstubAllGlobals()
  })

  it('restores a stored choice', async () => {
    localStorage.setItem('themeMode', 'dark')
    expect((await load()).mode.value).toBe('dark')
  })
})
