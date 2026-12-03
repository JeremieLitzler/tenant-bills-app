// The landlord's theme choice: 'system' follows the OS, 'light'/'dark' force it. Stored in
// localStorage under THEME_KEY (absent = system); the inline script in index.html reads the same
// key before the first paint and keeps following the OS while the choice is 'system'.
import { readonly, ref } from 'vue'

export type ThemeMode = 'system' | 'light' | 'dark'
export const THEME_KEY = 'theme'
const ORDER: ThemeMode[] = ['system', 'light', 'dark']

function stored(): ThemeMode {
  let value: string | null = null
  try {
    value = localStorage.getItem(THEME_KEY)
  } catch {
    // storage blocked: follow the system
  }
  return value === 'light' || value === 'dark' ? value : 'system'
}

function apply(mode: ThemeMode) {
  const dark =
    mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}

const mode = ref<ThemeMode>(stored())

export function useTheme() {
  function cycle() {
    mode.value = ORDER[(ORDER.indexOf(mode.value) + 1) % ORDER.length]!
    try {
      if (mode.value === 'system') localStorage.removeItem(THEME_KEY)
      else localStorage.setItem(THEME_KEY, mode.value)
    } catch {
      // storage blocked: the choice applies until the next reload
    }
    apply(mode.value)
  }
  return { mode: readonly(mode), cycle }
}
