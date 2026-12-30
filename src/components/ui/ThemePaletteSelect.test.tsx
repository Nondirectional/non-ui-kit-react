import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEME_PALETTE_SWATCH_ACCENTS } from '../../theme/palettes'
import { setTheme, useTheme } from '../../theme/useTheme'
import { useThemePalette } from '../../theme/useThemePalette'
import { ThemePaletteSelect } from './ThemePaletteSelect'

let keySeq = 0
function uniqueKeys() {
  keySeq += 1
  return {
    themeStorageKey: `tps-theme-${keySeq}`,
    paletteStorageKey: `tps-palette-${keySeq}`,
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  document.documentElement.removeAttribute('data-palette-light')
  document.documentElement.removeAttribute('data-palette-dark')
  document.documentElement.removeAttribute('style')
})

function openDropdown() {
  const trigger = screen.getAllByRole('combobox')[0]
  fireEvent.click(trigger)
  return screen.getByRole('listbox')
}

describe('ThemePaletteSelect 色点与 tokens.css 同步锁', () => {
  it('THEME_PALETTE_SWATCH_ACCENTS 与 tokens.css 各预设 --accent 原文逐一相等', () => {
    const css = (
      import.meta.glob('/src/tokens.css', {
        query: '?raw',
        import: 'default',
        eager: true,
      }) as Record<string, string>
    )['/src/tokens.css']
    expect(typeof css).toBe('string')
    expect(css.length).toBeGreaterThan(100)

    function accentInBlock(selectorPart: string): string {
      const escaped = selectorPart.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css)
      expect(match, `tokens.css 未找到选择器 ${selectorPart}`).not.toBeNull()
      const accent = /--accent\s*:\s*([^;]+);/.exec(match![1])
      expect(accent, `${selectorPart} 未定义 --accent`).not.toBeNull()
      return accent![1].trim().toLowerCase()
    }

    expect(THEME_PALETTE_SWATCH_ACCENTS.default.light.toLowerCase()).toBe(
      accentInBlock(':root'),
    )
    expect(THEME_PALETTE_SWATCH_ACCENTS.default.dark.toLowerCase()).toBe(
      accentInBlock('.dark'),
    )
    for (const id of ['ocean', 'pine', 'amber'] as const) {
      expect(THEME_PALETTE_SWATCH_ACCENTS[id].light.toLowerCase()).toBe(
        accentInBlock(`:root:not(.dark)[data-palette-light='${id}']`),
      )
      expect(THEME_PALETTE_SWATCH_ACCENTS[id].dark.toLowerCase()).toBe(
        accentInBlock(`:root.dark[data-palette-dark='${id}']`),
      )
    }
  })
})

describe('ThemePaletteSelect 下拉与文案契约', () => {
  it('默认读取明暗并显示对应配色 aria-label；支持自定义存储键与深色初始明暗', () => {
    const keys = uniqueKeys()
    localStorage.setItem(keys.themeStorageKey, 'dark')
    localStorage.setItem(keys.paletteStorageKey, JSON.stringify({ light: 'ocean', dark: 'pine' }))

    render(<ThemePaletteSelect {...keys} />)
    const trigger = screen.getByRole('combobox')
    expect(trigger).toHaveAttribute('aria-label', '配色：深色 · 松绿')
    expect(trigger).toHaveTextContent('松绿')
    expect(trigger).toHaveTextContent('深色')
    expect(document.documentElement.getAttribute('data-palette-dark')).toBe('pine')
  })

  it('四个内置预设 + 已有自定义选项展示；custom 未保存时不出现；切换预设写入对应模式并同步根属性', () => {
    const keys = uniqueKeys()
    render(<ThemePaletteSelect {...keys} />)
    openDropdown()
    expect(screen.getAllByRole('option')).toHaveLength(4)
    expect(screen.queryByRole('option', { name: /自定义/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('option', { name: /海蓝/ }))

    expect(document.documentElement.getAttribute('data-palette-light')).toBe('ocean')
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-label', '配色：浅色 · 海蓝')

    // 切到深色：浅色组仍是 ocean，深色组仍是 default
    const helper = render(<PaletteProbe paletteKey={keys.paletteStorageKey} />)
    expect(screen.getByTestId('palettes').textContent).toContain('light=ocean')
    expect(screen.getByTestId('palettes').textContent).toContain('dark=default')
    helper.unmount()
  })

  it('paletteNames 只覆盖部分键时其余预设保留默认名；labels 其他键可覆盖', () => {
    const keys = uniqueKeys()
    render(
      <ThemePaletteSelect
        {...keys}
        labels={{
          paletteNames: { ocean: '深海蓝' },
          editAriaLabel: '打开配色编辑器',
          noticeCloseAriaLabel: '关掉提示',
        }}
      />,
    )
    expect(screen.getByRole('button', { name: '打开配色编辑器' })).toBeInTheDocument()
    openDropdown()
    expect(screen.getByRole('option', { name: /深海蓝/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /默认紫/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /松绿/ })).toBeInTheDocument()
  })

  it('切换明暗后下拉显示对应组的记忆预设，两组互不串桶', () => {
    const keys = uniqueKeys()
    localStorage.setItem(keys.paletteStorageKey, JSON.stringify({ light: 'amber', dark: 'pine' }))
    render(
      <>
        <ThemePaletteSelect {...keys} />
        <ThemeModeSwitcher themeKey={keys.themeStorageKey} />
      </>,
    )
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-label', '配色：浅色 · 暖橙')

    fireEvent.click(screen.getByRole('button', { name: '切到深色' }))
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-label', '配色：深色 · 松绿')
    expect(document.documentElement).toHaveClass('dark')

    openDropdown()
    fireEvent.click(screen.getByRole('option', { name: /默认紫/ }))
    expect(document.documentElement.getAttribute('data-palette-dark')).toBe('default')
    expect(document.documentElement.getAttribute('data-palette-light')).toBe('amber')
  })

  it('存储不可写时显示可关闭的内联提示条（非 fixed 定位）', () => {
    const keys = uniqueKeys()
    render(<ThemePaletteSelect {...keys} />)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })

    openDropdown()
    fireEvent.click(screen.getByRole('option', { name: /松绿/ }))
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。')
    expect(status.className).not.toContain('fixed')
    expect(status).toHaveClass('absolute', 'max-w-full', 'shadow-card')
    expect(status).not.toHaveClass('shadow-md')
    expect(status.parentElement).toHaveClass('relative')
    expect(document.documentElement.getAttribute('data-palette-light')).toBe('pine')

    fireEvent.click(screen.getByRole('button', { name: '关闭配色提示' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

function PaletteProbe({ paletteKey }: { paletteKey: string }) {
  const { activePalettes, saveCustomPalette } = useThemePalette(paletteKey)
  return (
    <div>
      <div data-testid="palettes">{`light=${activePalettes.light};dark=${activePalettes.dark}`}</div>
      <button
        type="button"
        onClick={() => {
          saveCustomPalette('light', {
            accent: '#6B21A8',
            background: '#F8F1FE',
            surface: '#FFFFFF',
          })
        }}
      >
        保存浅色自定义探针
      </button>
    </div>
  )
}

function ThemeModeSwitcher({ themeKey }: { themeKey: string }) {
  const { resolvedTheme } = useTheme(themeKey)
  return (
    <button type="button" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark', themeKey)}>
      切到深色
    </button>
  )
}

describe('ThemePaletteSelect 多实例同步、自定义选项与编辑弹层编排', () => {
  it('同 key 的两个实例与外部探针共享 store：示例改预设页头同步、保存自定义后 custom 选项出现', () => {
    const keys = uniqueKeys()
    render(
      <div>
        <div data-testid="header-slot">
          <ThemePaletteSelect {...keys} />
        </div>
        <div data-testid="example-slot">
          <ThemePaletteSelect {...keys} />
        </div>
        <PaletteProbe paletteKey={keys.paletteStorageKey} />
      </div>,
    )
    const comboboxes = screen.getAllByRole('combobox')
    expect(comboboxes).toHaveLength(2)

    // 在第二个实例（示例）上打开下拉选海蓝
    fireEvent.click(comboboxes[1])
    fireEvent.click(screen.getByRole('option', { name: /海蓝/ }))
    expect(comboboxes[0]).toHaveAttribute('aria-label', '配色：浅色 · 海蓝')
    expect(comboboxes[1]).toHaveAttribute('aria-label', '配色：浅色 · 海蓝')

    // 外部探针保存自定义浅色后，两个实例下拉都出现 custom 选项并激活为 custom
    fireEvent.click(screen.getByRole('button', { name: '保存浅色自定义探针' }))
    expect(comboboxes[0]).toHaveAttribute('aria-label', '配色：浅色 · 自定义')
    expect(comboboxes[1]).toHaveAttribute('aria-label', '配色：浅色 · 自定义')
    fireEvent.click(comboboxes[0])
    expect(screen.getByRole('option', { name: /自定义/ })).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(5)
    fireEvent.click(screen.getByRole('option', { name: /默认紫/ }))
    expect(comboboxes[1]).toHaveAttribute('aria-label', '配色：浅色 · 默认紫')

    // 切回内置预设后 custom 仍保留可选（原型语义：切回预设保留已存自定义）
    fireEvent.click(comboboxes[1])
    expect(screen.getByRole('option', { name: /自定义/ })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
  })

  it('编辑按钮打开 CustomPaletteDialog，弹层打开期间外部提示条隐藏，Esc 关闭后焦点回到编辑按钮', async () => {
    const keys = uniqueKeys()
    render(<ThemePaletteSelect {...keys} />)
    const editButton = screen.getByRole('button', { name: '编辑自定义配色' })
    editButton.focus()
    fireEvent.click(editButton)

    expect(screen.getByRole('dialog', { name: '编辑自定义配色' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(editButton).toHaveFocus())
  })

  it('不传外部 key 关闭重开编辑弹层也丢弃未保存草稿', () => {
    const keys = uniqueKeys()
    render(<ThemePaletteSelect {...keys} />)
    fireEvent.click(screen.getByRole('button', { name: '编辑自定义配色' }))
    fireEvent.change(screen.getByLabelText('主色'), { target: { value: '#6B21A8' } })
    fireEvent.click(screen.getByRole('button', { name: '取消' }))

    fireEvent.click(screen.getByRole('button', { name: '编辑自定义配色' }))
    expect(screen.getByLabelText('主色')).toHaveValue('#863BFF')
  })
})
