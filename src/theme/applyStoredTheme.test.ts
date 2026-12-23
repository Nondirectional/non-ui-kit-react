import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyStoredTheme } from './applyStoredTheme'

function stubColorScheme(dark: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)' && dark,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })),
  )
}

describe('applyStoredTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('存储为 dark 时挂上 .dark', () => {
    localStorage.setItem('theme', 'dark')
    applyStoredTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('存储为 light 时不挂 .dark', () => {
    localStorage.setItem('theme', 'light')
    applyStoredTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('支持自定义 storage key', () => {
    localStorage.setItem('app-theme', 'dark')
    applyStoredTheme('app-theme')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('无存储值时跟随系统（测试环境默认亮色）', () => {
    applyStoredTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('system 与无存储值在深色系统下挂 .dark', () => {
    stubColorScheme(true)
    applyStoredTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'system')
    applyStoredTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('显式 light 在深色系统下仍保持浅色', () => {
    stubColorScheme(true)
    localStorage.setItem('theme', 'light')
    applyStoredTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('非法存储值按 system 解析，在深色系统下挂 .dark', () => {
    stubColorScheme(true)
    localStorage.setItem('theme', 'blue')
    applyStoredTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('存储读取被拒绝时按 system 解析，在深色系统下挂 .dark', () => {
    stubColorScheme(true)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage denied')
    })

    expect(() => applyStoredTheme()).not.toThrow()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})
