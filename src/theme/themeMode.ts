export type ThemeSetting = 'light' | 'dark' | 'system'

export const DEFAULT_THEME_STORAGE_KEY = 'theme'

export const DARK_QUERY = '(prefers-color-scheme: dark)'

function isThemeSetting(value: unknown): value is ThemeSetting {
  return value === 'light' || value === 'dark' || value === 'system'
}

export function readStoredThemeSetting(key = DEFAULT_THEME_STORAGE_KEY): ThemeSetting {
  try {
    const value = localStorage.getItem(key)
    if (isThemeSetting(value)) return value
  } catch {
    // localStorage 不可用或读取被拒绝时按 system 处理。
  }
  return 'system'
}

export function resolveThemeSetting(setting: ThemeSetting): 'light' | 'dark' {
  if (setting === 'system') {
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
  }
  return setting
}
