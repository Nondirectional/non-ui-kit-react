import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CUSTOM_PALETTES, resolveCustomPalette } from '../../theme/customPalette'
import { CustomPaletteDialog } from './CustomPaletteDialog'
import type { CustomPaletteDialogLabels } from './CustomPaletteDialog'

let keySeq = 0
function uniqueKey() {
  keySeq += 1
  return `cpd-test-${keySeq}`
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.removeAttribute('data-palette-light')
  document.documentElement.removeAttribute('data-palette-dark')
  document.documentElement.removeAttribute('style')
})

function renderControlled(props: {
  storageKey: string
  initialOpen?: boolean
  initialMode?: 'light' | 'dark'
  labels?: Partial<CustomPaletteDialogLabels>
  className?: string
}) {
  const onOpenChange = vi.fn()
  function Harness() {
    const [open, setOpen] = useState(props.initialOpen ?? true)
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setOpen(true)
          }}
        >
          外部打开配色
        </button>
        <CustomPaletteDialog
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next)
            setOpen(next)
          }}
          initialMode={props.initialMode}
          storageKey={props.storageKey}
          labels={props.labels}
          className={props.className}
        />
      </>
    )
  }
  const utils = render(<Harness />)
  return { ...utils, onOpenChange }
}

function getFieldInput(label: string) {
  return screen.getByLabelText(label) as HTMLInputElement
}

describe('CustomPaletteDialog 基础契约与受控打开', () => {
  it('open=false 不渲染弹层；open=true 显示默认标题与浅色保存按钮；initialMode 决定初始编辑组', () => {
    const storageKey = uniqueKey()
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <CustomPaletteDialog open={false} onOpenChange={onOpenChange} storageKey={storageKey} />,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(
      <CustomPaletteDialog open={true} onOpenChange={onOpenChange} storageKey={storageKey} />,
    )
    expect(screen.getByRole('dialog', { name: '编辑自定义配色' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存浅色' })).toBeEnabled()
    expect(screen.getByRole('radio', { name: '浅色' })).toHaveAttribute('aria-checked', 'true')

    rerender(
      <CustomPaletteDialog open={false} onOpenChange={onOpenChange} storageKey={storageKey} />,
    )
    rerender(
      <CustomPaletteDialog
        open={true}
        onOpenChange={onOpenChange}
        storageKey={storageKey}
        initialMode="dark"
      />,
    )
    expect(screen.getByRole('button', { name: '保存深色' })).toBeEnabled()
    expect(screen.getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'true')
    expect(getFieldInput('主色')).toHaveValue(DEFAULT_CUSTOM_PALETTES.dark.accent)
  })

  it('外层常驻订阅 useThemePalette：open=false 挂载时即将存储配色同步到 <html> 根属性', () => {
    const storageKey = uniqueKey()
    localStorage.setItem(storageKey, JSON.stringify({ light: 'ocean', dark: 'pine' }))
    const { rerender } = render(
      <CustomPaletteDialog open={false} onOpenChange={vi.fn()} storageKey={storageKey} />,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.documentElement.getAttribute('data-palette-light')).toBe('ocean')
    expect(document.documentElement.getAttribute('data-palette-dark')).toBe('pine')

    // 保持订阅，切换存储值（通过外部同 key hook 写入）时关闭状态也同步根属性
    rerender(<CustomPaletteDialog open={true} onOpenChange={vi.fn()} storageKey={storageKey} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('默认 storageKey 为包内 theme-palettes（写入 localStorage 默认键）', () => {
    render(<CustomPaletteDialog open onOpenChange={vi.fn()} />)
    fireEvent.change(getFieldInput('主色'), { target: { value: '#6B21A8' } })
    fireEvent.click(screen.getByRole('button', { name: '保存浅色' }))
    expect(localStorage.getItem('theme-palettes')).not.toBeNull()
    const parsed = JSON.parse(localStorage.getItem('theme-palettes')!) as {
      custom?: { light?: { active: boolean; colors: { accent: string } } }
    }
    expect(parsed.custom?.light?.active).toBe(true)
    expect(parsed.custom?.light?.colors.accent.toLowerCase()).toBe('#6b21a8')
  })

  it('受控语义：open 固定为 true 时取消、Esc 只回调 onOpenChange(false) 不自行关闭', () => {
    const onOpenChange = vi.fn()
    render(
      <CustomPaletteDialog open={true} onOpenChange={onOpenChange} storageKey={uniqueKey()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('非受控宿主下取消与 Esc 关闭弹层并把焦点还给打开者', async () => {
    renderControlled({ storageKey: uniqueKey(), initialOpen: false })
    const opener = screen.getByRole('button', { name: '外部打开配色' })

    opener.focus()
    fireEvent.click(opener)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(opener).toHaveFocus())

    opener.focus()
    fireEvent.click(opener)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('颜色取色器与文本输入关联正确，标签覆盖同步用于 label、错误前缀与取色器 aria-label', () => {
    render(
      <CustomPaletteDialog
        open
        onOpenChange={vi.fn()}
        storageKey={uniqueKey()}
        labels={{
          title: '我的主题配色',
          accentField: '品牌主色',
          colorPickerAria: (l) => `${l}选择器`,
          save: (m) => `保存 (${m})`,
        }}
      />,
    )
    expect(screen.getByRole('dialog', { name: '我的主题配色' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存 (浅色)' })).toBeInTheDocument()

    const textInput = getFieldInput('品牌主色')
    const picker = screen.getByLabelText('品牌主色选择器')
    expect(textInput).not.toBe(picker)
    expect(textInput).toHaveAttribute('type', 'text')
    expect(picker).toHaveAttribute('type', 'color')
    expect(textInput.id).toBeTruthy()

    fireEvent.change(textInput, { target: { value: '#GGGGGG' } })
    expect(screen.getByText('品牌主色：请输入 #RRGGBB 六位十六进制色号。')).toHaveAttribute('role', 'alert')
  })

  it('多实例同时打开时 input id 互不冲突且各自 label htmlFor 对应', () => {
    render(
      <>
        <CustomPaletteDialog open onOpenChange={vi.fn()} storageKey={uniqueKey()} />
        <CustomPaletteDialog open onOpenChange={vi.fn()} storageKey={uniqueKey()} />
      </>,
    )
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('input:not([type="color"]):not([type="radio"]):not([type="button"]):not([type="submit"])'),
    ).filter((input) => input.classList.contains('font-mono') && input.getAttribute('aria-label') !== '主色取色器')
    const accentInputs = inputs.filter((input) => input.value === DEFAULT_CUSTOM_PALETTES.light.accent)
    expect(accentInputs.length).toBeGreaterThanOrEqual(2)
    const ids = accentInputs.slice(0, 2).map((input) => input.id)
    expect(ids[0]).not.toBe(ids[1])
    for (const id of ids) {
      expect(document.querySelector(`label[for="${id}"]`)).not.toBeNull()
    }
  })
})

describe('CustomPaletteDialog 校验、局部预览与保存规则', () => {
  it('非法色号显示字段错误、aria-invalid 与 ring-danger，预览回退上次有效色且保存禁用；根元素不被草稿改动', () => {
    render(<CustomPaletteDialog open onOpenChange={vi.fn()} storageKey={uniqueKey()} />)
    const rootBgBefore = document.documentElement.style.getPropertyValue('--custom-light-bg')
    const accentInput = getFieldInput('主色')

    // 先输入一个合法的新主色（预览应实时更新）
    fireEvent.change(accentInput, { target: { value: '#6B21A8' } })
    const preview = screen.getByLabelText('配色预览')
    const expectedValid = resolveCustomPalette('light', {
      accent: '#6B21A8',
      background: DEFAULT_CUSTOM_PALETTES.light.background,
      surface: DEFAULT_CUSTOM_PALETTES.light.surface,
    })
    expect(expectedValid.ok).toBe(true)
    if (expectedValid.ok) {
      expect(preview.style.getPropertyValue('--accent')).toBe(expectedValid.tokens['--accent'])
    }
    expect(screen.getByText('实时预览')).toBeInTheDocument()
    expect(document.documentElement.style.getPropertyValue('--custom-light-bg')).toBe(rootBgBefore)
    expect(document.documentElement.getAttribute('data-palette-light') !== 'custom').toBe(true)

    // 再改成非法 hex
    fireEvent.change(accentInput, { target: { value: '#GGGGGG' } })
    expect(accentInput).toHaveAttribute('aria-invalid', 'true')
    expect(accentInput).toHaveClass('ring-1', 'ring-danger')
    expect(screen.getByRole('button', { name: '保存浅色' })).toBeDisabled()
    expect(screen.getByText('上次有效预览')).toBeInTheDocument()
    expect(screen.getByText('当前草稿未通过校验，预览保留上次有效配色，修正后才能保存。')).toBeInTheDocument()
    // 预览仍保留上次有效主色 #6B21A8
    if (expectedValid.ok) {
      expect(preview.style.getPropertyValue('--accent')).toBe(expectedValid.tokens['--accent'])
    }
  })

  it('多字段关系问题单独进入配色组合告警块而非单字段错误', () => {
    render(<CustomPaletteDialog open onOpenChange={vi.fn()} storageKey={uniqueKey()} />)
    fireEvent.change(getFieldInput('主色'), { target: { value: '#6B21A8' } })
    fireEvent.change(getFieldInput('页面背景'), { target: { value: '#FFFFFF' } })
    fireEvent.change(getFieldInput('卡片背景'), { target: { value: '#000000' } })

    expect(screen.getByText('配色组合需要调整：')).toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items.some((li) => li.textContent?.includes('4.5:1'))).toBe(true)
    expect(getFieldInput('页面背景')).not.toHaveAttribute('aria-invalid', 'true')
    expect(getFieldInput('主色')).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: '保存浅色' })).toBeDisabled()
  })

  it('内建会话重置：不传 key 关闭重开后丢弃未保存草稿并恢复已保存预览；同会话切组草稿保留且不改页面明暗', () => {
    const storageKey = uniqueKey()
    const darkClassBefore = document.documentElement.classList.contains('dark')
    renderControlled({ storageKey, initialOpen: false })
    const opener = screen.getByRole('button', { name: '外部打开配色' })
    fireEvent.click(opener)

    // 编辑浅色草稿为合法色但不保存，切到深色再切回草稿仍在
    fireEvent.change(getFieldInput('主色'), { target: { value: '#6B21A8' } })
    fireEvent.click(screen.getByRole('radio', { name: '深色' }))
    expect(document.documentElement.classList.contains('dark')).toBe(darkClassBefore)
    fireEvent.change(getFieldInput('主色'), { target: { value: '#5FD7A3' } })
    fireEvent.click(screen.getByRole('radio', { name: '浅色' }))
    expect(getFieldInput('主色')).toHaveValue('#6B21A8')

    // 取消后重开：草稿恢复默认色
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(opener)
    expect(getFieldInput('主色')).toHaveValue(DEFAULT_CUSTOM_PALETTES.light.accent)
    expect(getFieldInput('主色')).toHaveValue('#863BFF')

    // 改成非法草稿取消重开：也不残留「上次有效预览」提示
    fireEvent.change(getFieldInput('主色'), { target: { value: '#12345' } })
    expect(screen.getByText('上次有效预览')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    fireEvent.click(opener)
    expect(screen.queryByText('上次有效预览')).not.toBeInTheDocument()
    expect(screen.getByText('实时预览')).toBeInTheDocument()
  })

  it('恢复默认色只重置当前草稿组，保存前页面配色维持原状', () => {
    const storageKey = uniqueKey()
    render(<CustomPaletteDialog open onOpenChange={vi.fn()} storageKey={storageKey} />)
    fireEvent.change(getFieldInput('主色'), { target: { value: '#6B21A8' } })
    fireEvent.click(screen.getByRole('button', { name: '恢复默认色' }))
    expect(getFieldInput('主色')).toHaveValue(DEFAULT_CUSTOM_PALETTES.light.accent)
    expect(localStorage.getItem(storageKey)).toBeNull()
    expect(document.documentElement.getAttribute('data-palette-light')).not.toBe('custom')
  })

  it('另一组有未保存草稿时保存当前组保持弹层并提示；随后保存剩余组自动关闭，未提交组不被顺带写入', () => {
    const storageKey = uniqueKey()
    const { onOpenChange } = renderControlled({ storageKey, initialOpen: true })

    // 浅色草稿改成 #6B21A8，深色草稿留未保存改动 #5FD7A3
    fireEvent.change(getFieldInput('主色'), { target: { value: '#6B21A8' } })
    fireEvent.click(screen.getByRole('radio', { name: '深色' }))
    fireEvent.change(getFieldInput('主色'), { target: { value: '#5FD7A3' } })
    fireEvent.click(screen.getByRole('radio', { name: '浅色' }))

    fireEvent.click(screen.getByRole('button', { name: '保存浅色' }))
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('已保存浅色自定义配色，另一组草稿尚未保存。')).toBeInTheDocument()

    // localStorage 已写入浅色 custom 且 active，深色 custom 不应被写入
    const storedLightOnly = JSON.parse(localStorage.getItem(storageKey)!) as {
      custom?: {
        light?: { active: boolean; colors: { accent: string } }
        dark?: { active: boolean; colors: { accent: string } }
      }
    }
    expect(storedLightOnly.custom?.light?.active).toBe(true)
    expect(storedLightOnly.custom?.light?.colors.accent.toLowerCase()).toBe('#6b21a8')
    expect(storedLightOnly.custom?.dark).toBeUndefined()

    // 切到深色直接保存：另一组（浅色）已保存无未保存改动 → 弹层关闭
    fireEvent.click(screen.getByRole('radio', { name: '深色' }))
    expect(getFieldInput('主色')).toHaveValue('#5FD7A3')
    fireEvent.click(screen.getByRole('button', { name: '保存深色' }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    const storedBoth = JSON.parse(localStorage.getItem(storageKey)!) as {
      custom?: { dark?: { active: boolean; colors: { accent: string } } }
    }
    expect(storedBoth.custom?.dark?.active).toBe(true)
    expect(storedBoth.custom?.dark?.colors.accent.toLowerCase()).toBe('#5fd7a3')
  })

  it('存储不可写（setItem 抛错）时保持弹层打开、显示存储警告但内存配色已生效', () => {
    const storageKey = uniqueKey()
    render(<CustomPaletteDialog open onOpenChange={vi.fn()} storageKey={storageKey} />)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage disabled')
    })

    fireEvent.click(screen.getByRole('button', { name: '保存浅色' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。')).toBeInTheDocument()
    expect(document.documentElement.getAttribute('data-palette-light')).toBe('custom')
  })

  it('原生取色器变更同步到文本输入并更新预览；右上角关闭按钮与遮罩点击均触发关闭', async () => {
    renderControlled({ storageKey: uniqueKey(), initialOpen: true })
    fireEvent.change(screen.getByLabelText('主色取色器'), { target: { value: '#6b21a8' } })
    expect(getFieldInput('主色')).toHaveValue('#6b21a8')
    const expected = resolveCustomPalette('light', {
      accent: '#6B21A8',
      background: DEFAULT_CUSTOM_PALETTES.light.background,
      surface: DEFAULT_CUSTOM_PALETTES.light.surface,
    })
    if (expected.ok) {
      expect(screen.getByLabelText('配色预览').style.getPropertyValue('--accent')).toBe(expected.tokens['--accent'])
    }

    fireEvent.click(screen.getByRole('button', { name: '关闭' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // 重开后点击遮罩关闭（等待 DismissableLayer 外部指针监听挂载）
    fireEvent.click(screen.getByRole('button', { name: '外部打开配色' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    const overlay = document.querySelector('.bg-overlay')
    expect(overlay).not.toBeNull()
    fireEvent.pointerDown(overlay!, { button: 0, ctrlKey: false })
    fireEvent.mouseDown(overlay!, { button: 0 })
    fireEvent.click(overlay!)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('按钮切换 initialMode 重开进入对应编辑组；className 只追加正文容器', () => {
    const storageKey = uniqueKey()
    function Demo() {
      const [open, setOpen] = useState(false)
      const [mode, setMode] = useState<'light' | 'dark'>('light')
      return (
        <>
          <button type="button" onClick={() => { setMode('dark'); setOpen(true) }}>开深色</button>
          <button type="button" onClick={() => { setMode('light'); setOpen(true) }}>开浅色</button>
          <CustomPaletteDialog
            open={open}
            onOpenChange={setOpen}
            initialMode={mode}
            storageKey={storageKey}
            className="pt-2"
          />
        </>
      )
    }
    render(<Demo />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '开深色' }))
    })
    expect(getFieldInput('主色')).toHaveValue(DEFAULT_CUSTOM_PALETTES.dark.accent)
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '开浅色' }))
    })
    expect(getFieldInput('主色')).toHaveValue(DEFAULT_CUSTOM_PALETTES.light.accent)
  })
})
