import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyStoredPalettes } from './applyStoredTheme'
import {
  DEFAULT_CUSTOM_PALETTES,
  resolveCustomPalette,
} from './customPalette'
import { THEME_PALETTES } from './palettes'

function rootPaletteAttributes(): [string | null, string | null] {
  const root = document.documentElement
  return [root.getAttribute('data-palette-light'), root.getAttribute('data-palette-dark')]
}

function customPropertyNames(mode: 'light' | 'dark'): string[] {
  const root = document.documentElement
  const prefix = `--custom-${mode}-`
  const names: string[] = []
  for (let index = 0; index < root.style.length; index += 1) {
    const name = root.style.item(index)
    if (name?.startsWith(prefix)) names.push(name)
  }
  return names
}

function clearCustomProperties(): void {
  const root = document.documentElement
  for (let index = root.style.length - 1; index >= 0; index -= 1) {
    const name = root.style.item(index)
    if (name?.startsWith('--custom-')) root.style.removeProperty(name)
  }
}

function resolveDefault(mode: 'light' | 'dark') {
  const resolved = resolveCustomPalette(mode, DEFAULT_CUSTOM_PALETTES[mode])
  if (!resolved.ok) throw new Error(`Default ${mode} custom palette must resolve`)
  return resolved
}

function expectCustomProperties(
  mode: 'light' | 'dark',
  tokens: Extract<ReturnType<typeof resolveCustomPalette>, { ok: true }>['tokens'],
): void {
  const root = document.documentElement
  for (const [token, value] of Object.entries(tokens)) {
    expect(root.style.getPropertyValue(`--custom-${mode}-${token.slice(2)}`)).toBe(
      value,
    )
  }
}

describe('配色预加载', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-palette-light')
    document.documentElement.removeAttribute('data-palette-dark')
    clearCustomProperties()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('按约定顺序公开四套内置配色', () => {
    expect(THEME_PALETTES).toEqual(['default', 'ocean', 'pine', 'amber'])
  })

  it('无存储时把两个模式都写为 default', () => {
    applyStoredPalettes()
    expect(rootPaletteAttributes()).toEqual(['default', 'default'])
  })

  it('从默认存储键恢复浅色和深色配色', () => {
    localStorage.setItem(
      'theme-palettes',
      JSON.stringify({ light: 'ocean', dark: 'pine' }),
    )

    applyStoredPalettes()

    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
  })

  it('支持自定义存储键', () => {
    localStorage.setItem(
      'my-app-palettes',
      JSON.stringify({ light: 'amber', dark: 'default' }),
    )

    applyStoredPalettes('my-app-palettes')

    expect(rootPaletteAttributes()).toEqual(['amber', 'default'])
  })

  it('单边缺失或非法时仅该模式回退 default', () => {
    localStorage.setItem(
      'partial-palette',
      JSON.stringify({ light: 'ocean', dark: 'unknown' }),
    )
    applyStoredPalettes('partial-palette')
    expect(rootPaletteAttributes()).toEqual(['ocean', 'default'])

    localStorage.setItem('single-palette', JSON.stringify({ dark: 'pine' }))
    applyStoredPalettes('single-palette')
    expect(rootPaletteAttributes()).toEqual(['default', 'pine'])
  })

  it('不可解析或非对象数据回退两边的 default', () => {
    localStorage.setItem('broken-palette', '{')
    applyStoredPalettes('broken-palette')
    expect(rootPaletteAttributes()).toEqual(['default', 'default'])

    localStorage.setItem('array-palette', JSON.stringify(['ocean', 'pine']))
    applyStoredPalettes('array-palette')
    expect(rootPaletteAttributes()).toEqual(['default', 'default'])
  })

  it('以存储和默认值为准写回属性，不沿用 HTML 上的旧属性', () => {
    document.documentElement.dataset.paletteLight = 'ocean'
    document.documentElement.dataset.paletteDark = 'pine'

    applyStoredPalettes()

    expect(rootPaletteAttributes()).toEqual(['default', 'default'])
  })

  it('存储读取异常时不抛出并回退 default', () => {
    document.documentElement.dataset.paletteLight = 'ocean'
    document.documentElement.dataset.paletteDark = 'pine'
    document.documentElement.style.setProperty('--custom-light-bg', '#123456')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked')
    })

    expect(() => applyStoredPalettes()).not.toThrow()
    expect(rootPaletteAttributes()).toEqual(['default', 'default'])
    expect(customPropertyNames('light')).toEqual([])
  })

  it('恢复浅深两组已启用的自定义配色和对应根变量', () => {
    const lightResolved = resolveDefault('light')
    const darkResolved = resolveDefault('dark')
    localStorage.setItem(
      'custom-both',
      JSON.stringify({
        light: 'ocean',
        dark: 'pine',
        custom: {
          light: { active: true, colors: lightResolved.colors },
          dark: { active: true, colors: darkResolved.colors },
        },
      }),
    )

    applyStoredPalettes('custom-both')

    expect(rootPaletteAttributes()).toEqual(['custom', 'custom'])
    expectCustomProperties('light', lightResolved.tokens)
    expectCustomProperties('dark', darkResolved.tokens)
  })

  it('旧版预设数据仍按原格式恢复，不残留自定义变量', () => {
    document.documentElement.style.setProperty('--custom-light-bg', '#123456')
    document.documentElement.style.setProperty('--custom-dark-bg', '#654321')
    localStorage.setItem(
      'legacy-palettes',
      JSON.stringify({ light: 'amber', dark: 'ocean' }),
    )

    applyStoredPalettes('legacy-palettes')

    expect(rootPaletteAttributes()).toEqual(['amber', 'ocean'])
    expect(customPropertyNames('light')).toEqual([])
    expect(customPropertyNames('dark')).toEqual([])
  })

  it('只清理本功能固定的配色变量，不删除同前缀的其他变量', () => {
    document.documentElement.style.setProperty('--custom-light-brand', '#123456')
    document.documentElement.style.setProperty('--custom-light-bg', '#654321')
    localStorage.setItem(
      'owned-custom-properties',
      JSON.stringify({ light: 'ocean', dark: 'pine' }),
    )

    applyStoredPalettes('owned-custom-properties')

    expect(
      document.documentElement.style.getPropertyValue('--custom-light-brand'),
    ).toBe('#123456')
    expect(document.documentElement.style.getPropertyValue('--custom-light-bg')).toBe(
      '',
    )
  })

  it('单组自定义损坏或未启用时只清理该组，另一组可用数据继续生效', () => {
    const darkResolved = resolveDefault('dark')
    localStorage.setItem(
      'partial-custom-palette',
      JSON.stringify({
        light: 'ocean',
        dark: 'pine',
        custom: {
          light: {
            active: true,
            colors: {
              accent: '#abc',
              background: '#ffffff',
              surface: '#ffffff',
            },
          },
          dark: { active: true, colors: darkResolved.colors },
        },
      }),
    )

    applyStoredPalettes('partial-custom-palette')

    expect(rootPaletteAttributes()).toEqual(['ocean', 'custom'])
    expect(customPropertyNames('light')).toEqual([])
    expectCustomProperties('dark', darkResolved.tokens)

    const lightResolved = resolveDefault('light')
    localStorage.setItem(
      'inactive-custom-palette',
      JSON.stringify({
        light: 'amber',
        dark: 'ocean',
        custom: {
          light: { active: false, colors: lightResolved.colors },
          dark: { active: false, colors: darkResolved.colors },
        },
      }),
    )

    applyStoredPalettes('inactive-custom-palette')

    expect(rootPaletteAttributes()).toEqual(['amber', 'ocean'])
    expect(customPropertyNames('light')).toEqual([])
    expect(customPropertyNames('dark')).toEqual([])
  })
})
