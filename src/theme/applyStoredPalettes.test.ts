import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyStoredPalettes } from './applyStoredTheme'
import { THEME_PALETTES } from './palettes'

function rootPaletteAttributes(): [string | null, string | null] {
  const root = document.documentElement
  return [root.getAttribute('data-palette-light'), root.getAttribute('data-palette-dark')]
}

describe('配色预加载', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-palette-light')
    document.documentElement.removeAttribute('data-palette-dark')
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
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked')
    })

    expect(() => applyStoredPalettes()).not.toThrow()
    expect(rootPaletteAttributes()).toEqual(['default', 'default'])
  })
})
