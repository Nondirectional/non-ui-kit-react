import { act, render, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyStoredPalettes } from './applyStoredTheme'
import {
  DEFAULT_CUSTOM_PALETTES,
  resolveCustomPalette,
} from './customPalette'
import type {
  ActivateCustomPaletteResult,
  SaveCustomPaletteResult,
} from './palettes'
import { useThemePalette } from './useThemePalette'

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

describe('useThemePalette', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-palette-light')
    document.documentElement.removeAttribute('data-palette-dark')
    clearCustomProperties()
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

  it('saveCustomPalette 校验成功后启用当前模式，并保留内置预设回退值', () => {
    const key = 'hook-custom-save-light'
    const lightResolved = resolveDefault('light')
    const { result } = renderHook(() => useThemePalette(key))

    let saved!: SaveCustomPaletteResult
    act(() => {
      saved = result.current.saveCustomPalette(
        'light',
        DEFAULT_CUSTOM_PALETTES.light,
      )
    })

    expect(saved).toMatchObject({ ok: true, persisted: true })
    if (!saved.ok) throw new Error('expected custom palette save to succeed')
    expect(saved.colors).toEqual(lightResolved.colors)
    expect(result.current.palettes).toEqual({ light: 'default', dark: 'default' })
    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'default',
    })
    expect(result.current.customPalettes).toEqual({
      light: lightResolved.colors,
      dark: undefined,
    })
    expect(result.current.lastWrite).toEqual({ persisted: true })
    expect(rootPaletteAttributes()).toEqual(['custom', 'default'])
    expectCustomProperties('light', lightResolved.tokens)
    expect(customPropertyNames('dark')).toEqual([])
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'default',
      dark: 'default',
      custom: {
        light: { active: true, colors: lightResolved.colors },
      },
    })
  })

  it('两组自定义独立保存，切回预设保留色值并可重新激活', () => {
    const key = 'hook-custom-both-modes'
    const lightResolved = resolveDefault('light')
    const darkResolved = resolveDefault('dark')
    const { result } = renderHook(() => useThemePalette(key))

    act(() => {
      result.current.saveCustomPalette('light', DEFAULT_CUSTOM_PALETTES.light)
      result.current.saveCustomPalette('dark', DEFAULT_CUSTOM_PALETTES.dark)
    })

    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'custom',
    })
    expect(rootPaletteAttributes()).toEqual(['custom', 'custom'])
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'default',
      dark: 'default',
      custom: {
        light: { active: true, colors: lightResolved.colors },
        dark: { active: true, colors: darkResolved.colors },
      },
    })

    act(() => result.current.setPalette('light', 'ocean'))

    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'default' })
    expect(result.current.activePalettes).toEqual({
      light: 'ocean',
      dark: 'custom',
    })
    expect(result.current.customPalettes).toEqual({
      light: lightResolved.colors,
      dark: darkResolved.colors,
    })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'custom'])
    expect(customPropertyNames('light')).toEqual([])
    expectCustomProperties('dark', darkResolved.tokens)
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'ocean',
      dark: 'default',
      custom: {
        light: { active: false, colors: lightResolved.colors },
        dark: { active: true, colors: darkResolved.colors },
      },
    })

    let activated!: ActivateCustomPaletteResult
    act(() => {
      activated = result.current.activateCustomPalette('light')
    })

    expect(activated).toEqual({ ok: true, persisted: true })
    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'default' })
    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'custom',
    })
    expect(rootPaletteAttributes()).toEqual(['custom', 'custom'])
    expectCustomProperties('light', lightResolved.tokens)
    expectCustomProperties('dark', darkResolved.tokens)
    expect(result.current.lastWrite).toEqual({ persisted: true })
  })

  it('activateCustomPalette 在没有已保存自定义时返回失败且不改动状态', () => {
    const key = 'hook-activate-missing'
    const initial = JSON.stringify({ light: 'ocean', dark: 'pine' })
    localStorage.setItem(key, initial)
    const { result } = renderHook(() => useThemePalette(key))
    const lastWriteBefore = result.current.lastWrite

    let activated!: ActivateCustomPaletteResult
    act(() => {
      activated = result.current.activateCustomPalette('dark')
    })

    expect(activated).toEqual({ ok: false })
    expect(result.current.activePalettes).toEqual({
      light: 'ocean',
      dark: 'pine',
    })
    expect(localStorage.getItem(key)).toBe(initial)
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
    expect(customPropertyNames('light')).toEqual([])
    expect(customPropertyNames('dark')).toEqual([])
    expect(result.current.lastWrite).toBe(lastWriteBefore)
  })

  it('saveCustomPalette 校验失败时返回字段问题且不改动 DOM 或存储', () => {
    const key = 'hook-custom-invalid'
    const darkResolved = resolveDefault('dark')
    const { result } = renderHook(() => useThemePalette(key))

    act(() => {
      result.current.saveCustomPalette('dark', DEFAULT_CUSTOM_PALETTES.dark)
    })
    const storageBefore = localStorage.getItem(key)
    const attributesBefore = rootPaletteAttributes()
    const stylesBefore = document.documentElement.style.cssText
    const lastWriteBefore = result.current.lastWrite

    let saved!: SaveCustomPaletteResult
    act(() => {
      saved = result.current.saveCustomPalette('light', {
        accent: '#12',
        background: '#ffffff',
        surface: '#ffffff',
      })
    })

    expect(saved.ok).toBe(false)
    if (saved.ok) throw new Error('expected invalid custom palette to fail')
    expect(saved.issues.length).toBeGreaterThan(0)
    expect(saved.issues.every((issue) => issue.message.length > 0)).toBe(true)
    expect(saved.issues.some((issue) => issue.fields.includes('accent'))).toBe(true)
    expect(result.current.activePalettes).toEqual({
      light: 'default',
      dark: 'custom',
    })
    expect(result.current.customPalettes).toEqual({
      light: undefined,
      dark: darkResolved.colors,
    })
    expect(localStorage.getItem(key)).toBe(storageBefore)
    expect(rootPaletteAttributes()).toEqual(attributesBefore)
    expect(document.documentElement.style.cssText).toBe(stylesBefore)
    expect(result.current.lastWrite).toBe(lastWriteBefore)
  })

  it('saveCustomPalette 在对比度组合不通过时返回问题并保留原配色', () => {
    const key = 'hook-custom-low-contrast'
    const initial = JSON.stringify({ light: 'ocean', dark: 'pine' })
    localStorage.setItem(key, initial)
    const { result } = renderHook(() => useThemePalette(key))
    const stylesBefore = document.documentElement.style.cssText
    expect(result.current.lastWrite).toBeUndefined()

    let saved!: SaveCustomPaletteResult
    act(() => {
      saved = result.current.saveCustomPalette('light', {
        accent: '#777777',
        background: '#ffffff',
        surface: '#ffffff',
      })
    })

    expect(saved.ok).toBe(false)
    if (saved.ok) throw new Error('expected low-contrast custom palette to fail')
    expect(saved.issues.length).toBeGreaterThan(0)
    expect(saved.issues.some((issue) => issue.fields.includes('accent'))).toBe(true)
    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(result.current.activePalettes).toEqual({
      light: 'ocean',
      dark: 'pine',
    })
    expect(result.current.customPalettes).toEqual({
      light: undefined,
      dark: undefined,
    })
    expect(localStorage.getItem(key)).toBe(initial)
    expect(rootPaletteAttributes()).toEqual(['ocean', 'pine'])
    expect(document.documentElement.style.cssText).toBe(stylesBefore)
    expect(result.current.lastWrite).toBeUndefined()
  })

  it('写入失败时保留两组内存自定义，后续重试补齐持久化', () => {
    const key = 'hook-custom-write-retry'
    const lightResolved = resolveDefault('light')
    const darkResolved = resolveDefault('dark')
    const originalSetItem = Storage.prototype.setItem
    let attempts = 0
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(
      (storageKey, value) => {
        attempts += 1
        if (attempts <= 2) throw new Error('quota exceeded')
        originalSetItem.call(localStorage, storageKey, value)
      },
    )
    const { result } = renderHook(() => useThemePalette(key))

    let lightSave!: SaveCustomPaletteResult
    act(() => {
      lightSave = result.current.saveCustomPalette(
        'light',
        DEFAULT_CUSTOM_PALETTES.light,
      )
    })
    expect(lightSave).toMatchObject({ ok: true, persisted: false })
    const firstFailedWrite = result.current.lastWrite
    expect(firstFailedWrite).toEqual({ persisted: false })
    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'default',
    })
    expect(rootPaletteAttributes()).toEqual(['custom', 'default'])
    expect(localStorage.getItem(key)).toBeNull()

    let darkSave!: SaveCustomPaletteResult
    act(() => {
      darkSave = result.current.saveCustomPalette(
        'dark',
        DEFAULT_CUSTOM_PALETTES.dark,
      )
    })
    expect(darkSave).toMatchObject({ ok: true, persisted: false })
    expect(result.current.lastWrite).toEqual({ persisted: false })
    expect(result.current.lastWrite).not.toBe(firstFailedWrite)
    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'custom',
    })
    expect(rootPaletteAttributes()).toEqual(['custom', 'custom'])
    expect(localStorage.getItem(key)).toBeNull()

    let retry!: SaveCustomPaletteResult
    act(() => {
      retry = result.current.saveCustomPalette(
        'dark',
        DEFAULT_CUSTOM_PALETTES.dark,
      )
    })
    expect(retry).toMatchObject({ ok: true, persisted: true })
    expect(result.current.lastWrite).toEqual({ persisted: true })
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'default',
      dark: 'default',
      custom: {
        light: { active: true, colors: lightResolved.colors },
        dark: { active: true, colors: darkResolved.colors },
      },
    })
  })

  it('setPalette 写入被拒绝时当前页启用内置预设，已存自定义仍保持启用', () => {
    const key = 'hook-builtin-write-denied'
    const lightResolved = resolveDefault('light')
    const { result } = renderHook(() => useThemePalette(key))

    act(() => {
      result.current.saveCustomPalette('light', DEFAULT_CUSTOM_PALETTES.light)
    })
    const storedBefore = localStorage.getItem(key)
    expect(JSON.parse(storedBefore ?? '')).toEqual({
      light: 'default',
      dark: 'default',
      custom: {
        light: { active: true, colors: lightResolved.colors },
      },
    })
    const lastWriteBefore = result.current.lastWrite
    expect(lastWriteBefore).toEqual({ persisted: true })

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })

    let setPaletteResult: void = undefined
    act(() => {
      setPaletteResult = result.current.setPalette('light', 'ocean')
    })

    expect(setPaletteResult).toBeUndefined()
    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'default' })
    expect(result.current.activePalettes).toEqual({
      light: 'ocean',
      dark: 'default',
    })
    expect(result.current.customPalettes.light).toEqual(lightResolved.colors)
    expect(result.current.lastWrite).toEqual({ persisted: false })
    expect(result.current.lastWrite).not.toBe(lastWriteBefore)
    expect(rootPaletteAttributes()).toEqual(['ocean', 'default'])
    expect(customPropertyNames('light')).toEqual([])
    expect(localStorage.getItem(key)).toBe(storedBefore)

    const storedAfter = JSON.parse(localStorage.getItem(key) ?? '')
    expect(storedAfter.custom.light).toEqual({
      active: true,
      colors: lightResolved.colors,
    })
  })

  it('连续写入失败时为每次成功变更发布新的 lastWrite', () => {
    const key = 'hook-last-write-fresh'
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    const { result } = renderHook(() => useThemePalette(key))
    expect(result.current.lastWrite).toBeUndefined()

    let saved!: SaveCustomPaletteResult
    act(() => {
      saved = result.current.saveCustomPalette(
        'light',
        DEFAULT_CUSTOM_PALETTES.light,
      )
    })
    expect(saved).toMatchObject({ ok: true, persisted: false })
    const afterSave = result.current.lastWrite
    expect(afterSave).toEqual({ persisted: false })

    act(() => result.current.setPalette('light', 'ocean'))
    const afterPreset = result.current.lastWrite
    expect(afterPreset).toEqual({ persisted: false })
    expect(afterPreset).not.toBe(afterSave)

    let activated!: ActivateCustomPaletteResult
    act(() => {
      activated = result.current.activateCustomPalette('light')
    })
    expect(activated).toEqual({ ok: true, persisted: false })
    expect(result.current.lastWrite).toEqual({ persisted: false })
    expect(result.current.lastWrite).not.toBe(afterPreset)
  })

  it('applyStoredPalettes 重新加载时清除 lastWrite', () => {
    const key = 'hook-last-write-reset'
    const { result } = renderHook(() => useThemePalette(key))
    expect(result.current.lastWrite).toBeUndefined()

    act(() => result.current.setPalette('light', 'ocean'))
    expect(result.current.lastWrite).toEqual({ persisted: true })

    act(() => applyStoredPalettes(key))
    expect(result.current.lastWrite).toBeUndefined()
  })

  it('跨标签顺序写入时读取另一边最新自定义并合并', () => {
    const key = 'hook-custom-cross-tab'
    const lightResolved = resolveDefault('light')
    const darkResolved = resolveDefault('dark')
    const { result } = renderHook(() => useThemePalette(key))

    localStorage.setItem(
      key,
      JSON.stringify({
        light: 'ocean',
        dark: 'pine',
        custom: {
          dark: { active: true, colors: darkResolved.colors },
        },
      }),
    )

    let saved!: SaveCustomPaletteResult
    act(() => {
      saved = result.current.saveCustomPalette(
        'light',
        DEFAULT_CUSTOM_PALETTES.light,
      )
    })

    expect(saved).toMatchObject({ ok: true, persisted: true })
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'ocean',
      dark: 'pine',
      custom: {
        light: { active: true, colors: lightResolved.colors },
        dark: { active: true, colors: darkResolved.colors },
      },
    })
    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'custom',
    })
    expect(result.current.customPalettes.dark).toEqual(darkResolved.colors)
    expect(rootPaletteAttributes()).toEqual(['custom', 'custom'])
  })

  it('同模式跨标签写入后，旧页选择预设仍保留对方新自定义色', () => {
    const key = 'hook-custom-cross-tab-same-mode-preset'
    const lightResolved = resolveDefault('light')
    const { result } = renderHook(() => useThemePalette(key))

    localStorage.setItem(
      key,
      JSON.stringify({
        light: 'ocean',
        dark: 'pine',
        custom: {
          light: { active: true, colors: lightResolved.colors },
        },
      }),
    )

    act(() => result.current.setPalette('light', 'amber'))

    expect(result.current.palettes).toEqual({ light: 'amber', dark: 'pine' })
    expect(result.current.activePalettes).toEqual({
      light: 'amber',
      dark: 'pine',
    })
    expect(result.current.customPalettes).toEqual({
      light: lightResolved.colors,
      dark: undefined,
    })
    expect(rootPaletteAttributes()).toEqual(['amber', 'pine'])
    expect(customPropertyNames('light')).toEqual([])
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'amber',
      dark: 'pine',
      custom: {
        light: { active: false, colors: lightResolved.colors },
      },
    })
  })

  it('同模式跨标签写入后，保存自定义保留对方最新内置预设回退', () => {
    const key = 'hook-custom-cross-tab-same-mode-save'
    const lightResolved = resolveDefault('light')
    const { result } = renderHook(() => useThemePalette(key))

    localStorage.setItem(
      key,
      JSON.stringify({ light: 'ocean', dark: 'pine' }),
    )

    let saved!: SaveCustomPaletteResult
    act(() => {
      saved = result.current.saveCustomPalette(
        'light',
        DEFAULT_CUSTOM_PALETTES.light,
      )
    })

    expect(saved).toMatchObject({ ok: true, persisted: true })
    expect(result.current.palettes).toEqual({ light: 'ocean', dark: 'pine' })
    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'pine',
    })
    expect(rootPaletteAttributes()).toEqual(['custom', 'pine'])
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'ocean',
      dark: 'pine',
      custom: {
        light: { active: true, colors: lightResolved.colors },
      },
    })
  })

  it('activateCustomPalette 会采用同模式在另一标签页最新保存的自定义', () => {
    const key = 'hook-custom-cross-tab-activate'
    const lightResolved = resolveDefault('light')
    const { result } = renderHook(() => useThemePalette(key))

    localStorage.setItem(
      key,
      JSON.stringify({
        light: 'amber',
        dark: 'pine',
        custom: {
          light: { active: false, colors: lightResolved.colors },
        },
      }),
    )

    let activated!: ActivateCustomPaletteResult
    act(() => {
      activated = result.current.activateCustomPalette('light')
    })

    expect(activated).toEqual({ ok: true, persisted: true })
    expect(result.current.palettes).toEqual({ light: 'amber', dark: 'pine' })
    expect(result.current.activePalettes).toEqual({
      light: 'custom',
      dark: 'pine',
    })
    expect(rootPaletteAttributes()).toEqual(['custom', 'pine'])
    expectCustomProperties('light', lightResolved.tokens)
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toEqual({
      light: 'amber',
      dark: 'pine',
      custom: {
        light: { active: true, colors: lightResolved.colors },
      },
    })
  })

  it('旧数据和单组损坏的自定义按模式回退，另一组继续生效', () => {
    const oldKey = 'hook-custom-legacy'
    localStorage.setItem(
      oldKey,
      JSON.stringify({ light: 'amber', dark: 'ocean' }),
    )
    const legacy = renderHook(() => useThemePalette(oldKey))

    expect(legacy.result.current.palettes).toEqual({
      light: 'amber',
      dark: 'ocean',
    })
    expect(legacy.result.current.activePalettes).toEqual({
      light: 'amber',
      dark: 'ocean',
    })
    expect(legacy.result.current.customPalettes).toEqual({
      light: undefined,
      dark: undefined,
    })
    expect(rootPaletteAttributes()).toEqual(['amber', 'ocean'])
    expect(customPropertyNames('light')).toEqual([])
    expect(customPropertyNames('dark')).toEqual([])

    const partialKey = 'hook-custom-partial-corrupt'
    const darkResolved = resolveDefault('dark')
    localStorage.setItem(
      partialKey,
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
    const partial = renderHook(() => useThemePalette(partialKey))

    expect(partial.result.current.palettes).toEqual({
      light: 'ocean',
      dark: 'pine',
    })
    expect(partial.result.current.activePalettes).toEqual({
      light: 'ocean',
      dark: 'custom',
    })
    expect(partial.result.current.customPalettes).toEqual({
      light: undefined,
      dark: darkResolved.colors,
    })
    expect(rootPaletteAttributes()).toEqual(['ocean', 'custom'])
    expect(customPropertyNames('light')).toEqual([])
    expectCustomProperties('dark', darkResolved.tokens)
  })

  it('同一存储键的多个调用方共享自定义配色状态', () => {
    const key = 'hook-custom-shared'
    const lightResolved = resolveDefault('light')
    const first = renderHook(() => useThemePalette(key))
    const second = renderHook(() => useThemePalette(key))

    act(() => {
      first.result.current.saveCustomPalette(
        'light',
        DEFAULT_CUSTOM_PALETTES.light,
      )
    })

    expect(second.result.current.activePalettes.light).toBe('custom')
    expect(second.result.current.customPalettes.light).toEqual(
      lightResolved.colors,
    )
  })
})
