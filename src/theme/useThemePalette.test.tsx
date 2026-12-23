import { act, render, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useThemePalette } from './useThemePalette'

function rootPaletteAttributes(): [string | null, string | null] {
  const root = document.documentElement
  return [root.getAttribute('data-palette-light'), root.getAttribute('data-palette-dark')]
}

describe('useThemePalette', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-palette-light')
    document.documentElement.removeAttribute('data-palette-dark')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('默认读取 theme-palettes，缺失时返回并应用 default', () => {
    const { result } = renderHook(() => useThemePalette())

    expect(result.current.palettes).toEqual({ light: 'default', dark: 'default' })
    expect(rootPaletteAttributes()).toEqual(['default', 'default'])
    expect(localStorage.getItem('theme-palettes')).toBeNull()
  })

  it('单边损坏时只让对应模式回到 default', () => {
    localStorage.setItem(
      'hook-partial',
      JSON.stringify({ light: 'ocean', dark: 'invalid' }),
    )

    const { result } = renderHook(() => useThemePalette('hook-partial'))

    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'default' })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'default'])
  })

  it('setPalette 只更新所选模式、持久化并立即改写根属性', () => {
    localStorage.setItem(
      'hook-write',
      JSON.stringify({ light: 'ocean', dark: 'pine' }),
    )
    const { result } = renderHook(() => useThemePalette('hook-write'))

    act(() => result.current.setPalette('light', 'amber'))
    expect(result.current.palettes).toEqual({ light: 'amber', dark: 'pine' })
    expect(JSON.parse(localStorage.getItem('hook-write') ?? '')).toEqual({
      light: 'amber',
      dark: 'pine',
    })
    expect(rootPaletteAttributes()).toEqual(['amber', 'pine'])

    act(() => result.current.setPalette('dark', 'default'))
    expect(result.current.palettes).toEqual({ light: 'amber', dark: 'default' })
    expect(JSON.parse(localStorage.getItem('hook-write') ?? '')).toEqual({
      light: 'amber',
      dark: 'default',
    })
    expect(rootPaletteAttributes()).toEqual(['amber', 'default'])
  })

  it('同一存储键的多个调用方共享即时状态', () => {
    const first = renderHook(() => useThemePalette('hook-shared'))
    const second = renderHook(() => useThemePalette('hook-shared'))

    act(() => first.result.current.setPalette('light', 'ocean'))
    expect(second.result.current.palettes).toEqual({ light: 'ocean', dark: 'default' })

    act(() => second.result.current.setPalette('dark', 'pine'))
    expect(first.result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
  })

  it('自定义存储键只写自己的位置，不影响默认键', () => {
    const { result } = renderHook(() => useThemePalette('hook-custom'))

    act(() => result.current.setPalette('light', 'ocean'))

    expect(JSON.parse(localStorage.getItem('hook-custom') ?? '')).toEqual({
      light: 'ocean',
      dark: 'default',
    })
    expect(localStorage.getItem('theme-palettes')).toBeNull()
  })

  it('浏览器拒绝存储读写时，当前页仍能读取默认值并切换配色', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked')
    })

    const { result } = renderHook(() => useThemePalette('hook-blocked'))
    expect(result.current.palettes).toEqual({ light: 'default', dark: 'default' })

    act(() => result.current.setPalette('light', 'ocean'))
    act(() => result.current.setPalette('dark', 'pine'))

    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])

    act(() => result.current.setPalette('light', 'amber'))
    expect(result.current.palettes).toEqual({ light: 'amber', dark: 'pine' })
    expect(rootPaletteAttributes()).toEqual(['amber', 'pine'])
  })

  it('读取正常但写入持续被拒绝时，两边修改都保留在内存', () => {
    const key = 'palette-write-only-blocked'
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage write blocked')
    })

    const { result } = renderHook(() => useThemePalette(key))
    act(() => result.current.setPalette('light', 'ocean'))
    act(() => result.current.setPalette('dark', 'pine'))

    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('接入 Hook 时从存储和默认值初始化，不把静态 HTML 属性当作内存状态', () => {
    document.documentElement.dataset.paletteLight = 'ocean'
    document.documentElement.dataset.paletteDark = 'pine'

    const { result } = renderHook(() => useThemePalette('hook-html-attrs'))

    expect(result.current.palettes).toEqual({ light: 'default', dark: 'default' })
    expect(rootPaletteAttributes()).toEqual(['default', 'default'])
  })

  it('首轮渲染不改写根属性，提交后由 layout effect 应用', () => {
    localStorage.setItem(
      'hook-render',
      JSON.stringify({ light: 'ocean', dark: 'pine' }),
    )
    document.documentElement.dataset.paletteLight = 'amber'
    document.documentElement.dataset.paletteDark = 'ocean'
    let attributesDuringRender: [string | null, string | null] | null = null

    function Probe() {
      useThemePalette('hook-render')
      attributesDuringRender = rootPaletteAttributes()
      return null
    }

    render(<Probe />)

    expect(attributesDuringRender).toEqual(['amber', 'ocean'])
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
  })

  it('替换挂载 key 时重新应用已初始化 store 的状态', () => {
    const keyA = 'paletteTestKeyA'
    const keyB = 'paletteTestKeyB'
    localStorage.setItem(
      keyA,
      JSON.stringify({ light: 'ocean', dark: 'default' }),
    )
    localStorage.setItem(
      keyB,
      JSON.stringify({ light: 'amber', dark: 'pine' }),
    )
    const first = renderHook(
      ({ storageKey }: { storageKey: string }) => useThemePalette(storageKey),
      { initialProps: { storageKey: keyA } },
    )
    expect(rootPaletteAttributes()).toEqual(['ocean', 'default'])

    const second = renderHook(() => useThemePalette(keyB))
    expect(rootPaletteAttributes()).toEqual(['amber', 'pine'])
    second.unmount()

    document.documentElement.dataset.paletteLight = 'default'
    document.documentElement.dataset.paletteDark = 'default'

    first.rerender({ storageKey: keyB })

    expect(first.result.current.palettes).toEqual({ light: 'amber', dark: 'pine' })
    expect(rootPaletteAttributes()).toEqual(['amber', 'pine'])
  })

  it('写入一边时合并存储中最新的另一边，避免覆盖其他标签页', () => {
    const key = 'palette-stale-merge'
    localStorage.setItem(key, JSON.stringify({ light: 'default', dark: 'default' }))
    const { result } = renderHook(() => useThemePalette(key))

    localStorage.setItem(key, JSON.stringify({ light: 'ocean', dark: 'default' }))
    act(() => result.current.setPalette('dark', 'pine'))

    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'ocean',
      dark: 'pine',
    })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])

    localStorage.setItem(key, JSON.stringify({ light: 'ocean', dark: 'amber' }))
    act(() => result.current.setPalette('light', 'pine'))

    expect(result.current.palettes).toEqual({ light: 'pine', dark: 'amber' })
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'pine',
      dark: 'amber',
    })
    expect(rootPaletteAttributes()).toEqual(['pine', 'amber'])
  })

  it('写入失败后保留未保存的一边，后续切换重试并持久化两边', () => {
    const key = 'palette-failed-write-retry'
    const originalSetItem = Storage.prototype.setItem
    let attempts = 0
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((storageKey, value) => {
      attempts += 1
      if (attempts === 1) throw new Error('quota exceeded')
      originalSetItem.call(localStorage, storageKey, value)
    })

    const { result } = renderHook(() => useThemePalette(key))
    act(() => result.current.setPalette('light', 'ocean'))

    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'default' })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'default'])
    expect(localStorage.getItem(key)).toBeNull()

    act(() => result.current.setPalette('dark', 'pine'))

    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'ocean',
      dark: 'pine',
    })
  })

  it('导入根入口不会主动改写当前配色属性', async () => {
    document.documentElement.dataset.paletteLight = 'ocean'
    document.documentElement.dataset.paletteDark = 'pine'
    localStorage.setItem(
      'theme-palettes',
      JSON.stringify({ light: 'amber', dark: 'default' }),
    )

    await import('../index')

    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
  })
})
