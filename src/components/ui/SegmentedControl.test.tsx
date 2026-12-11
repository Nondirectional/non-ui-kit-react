import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SegmentedControl, SegmentedControlItem } from './SegmentedControl'
import { IconMonitor, IconMoon, IconSun } from '../../icons'

/** 主题行的真实形态（参考截图四档去掉「柔和深色」——配色不在本组件范围内） */
function renderControl(
  props: {
    value?: string
    defaultValue?: string
    onValueChange?: (v: string) => void
    disabled?: boolean
  } = {},
) {
  return render(
    <SegmentedControl aria-label="主题" {...props}>
      <SegmentedControlItem value="light" icon={<IconSun size={16} />}>
        浅色
      </SegmentedControlItem>
      <SegmentedControlItem value="dark" icon={<IconMoon size={16} />}>
        深色
      </SegmentedControlItem>
      <SegmentedControlItem value="system" icon={<IconMonitor size={16} />}>
        跟随系统
      </SegmentedControlItem>
    </SegmentedControl>,
  )
}

describe('SegmentedControl 受控铁律', () => {
  it('点击只派发 onValueChange，选中态仍由外部 value 决定', () => {
    const onValueChange = vi.fn()
    renderControl({ value: 'light', onValueChange })
    fireEvent.click(screen.getByRole('radio', { name: '深色' }))
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(onValueChange).toHaveBeenCalledWith('dark')
    // 不回写：外部 value 没变，选中态不许自己迁移
    expect(screen.getByRole('radio', { name: '浅色' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'false')
  })

  it('非受控 defaultValue 生效，点击后选中迁移（Radix 原生能力）', () => {
    renderControl({ defaultValue: 'light' })
    fireEvent.click(screen.getByRole('radio', { name: '跟随系统' }))
    expect(screen.getByRole('radio', { name: '跟随系统' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '浅色' })).toHaveAttribute('aria-checked', 'false')
  })

  it('无 value / defaultValue 时全部未选', () => {
    render(<SegmentedControl aria-label="粒度"><SegmentedControlItem value="day">天</SegmentedControlItem></SegmentedControl>)
    expect(screen.getByRole('radio', { name: '天' })).toHaveAttribute('aria-checked', 'false')
  })
})

describe('SegmentedControl 角色与可访问名', () => {
  it('容器 role=radiogroup + aria-label；段 role=radio 且文本即名称', () => {
    renderControl({ value: 'light' })
    expect(screen.getByRole('radiogroup', { name: '主题' })).toBeInTheDocument()
    for (const name of ['浅色', '深色', '跟随系统']) {
      expect(screen.getByRole('radio', { name })).toBeInTheDocument()
    }
  })

  it('纯图标段可经 aria-label 查询', () => {
    render(
      <SegmentedControl aria-label="布局" defaultValue="grid">
        <SegmentedControlItem value="grid" aria-label="网格" icon={<IconSun size={16} />} />
        <SegmentedControlItem value="list" aria-label="列表" icon={<IconMoon size={16} />} />
      </SegmentedControl>,
    )
    expect(screen.getByRole('radio', { name: '网格' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '列表' })).toHaveAttribute('aria-checked', 'false')
  })
})

describe('SegmentedControl 键盘', () => {
  it('←/→ 漫游即选：聚焦首段后 ArrowRight 派发下一段的值', async () => {
    const onValueChange = vi.fn()
    renderControl({ value: 'light', onValueChange })
    const first = screen.getByRole('radio', { name: '浅色' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    // Radix 用 setTimeout 移动焦点，随后 onFocus 触发 click 完成「漫游即选」
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith('dark'))
  })
})

describe('SegmentedControl 键盘（回退）', () => {
  it('ArrowLeft 从中间段回到上一段', async () => {
    const onValueChange = vi.fn()
    renderControl({ value: 'dark', onValueChange })
    const middle = screen.getByRole('radio', { name: '深色' })
    middle.focus()
    fireEvent.keyDown(middle, { key: 'ArrowLeft' })
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith('light'))
  })
})

describe('SegmentedControl 禁用', () => {
  it('单段禁用：不可点、无回调、半透明', () => {
    const onValueChange = vi.fn()
    render(
      <SegmentedControl aria-label="主题" value="light" onValueChange={onValueChange}>
        <SegmentedControlItem value="light">浅色</SegmentedControlItem>
        <SegmentedControlItem value="dark" disabled>
          深色
        </SegmentedControlItem>
      </SegmentedControl>,
    )
    const dark = screen.getByRole('radio', { name: '深色' })
    expect(dark).toBeDisabled()
    // Radix 会同时打 data-disabled（组级 disabled 也是这个标记），样式与 E2E 选择器都靠它
    expect(dark).toHaveAttribute('data-disabled', '')
    expect(dark).toHaveClass('disabled:opacity-50')
    // 注：这里的「不回调」由浏览器语义保证（react-dom 对 disabled button 不派发 click 监听），
    // 不是组件逻辑的功劳——组件侧的真守卫是上面的 disabled 属性透传。
    fireEvent.click(dark)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('整组禁用：所有段不可点、无回调', () => {
    const onValueChange = vi.fn()
    renderControl({ value: 'light', onValueChange, disabled: true })
    expect(screen.getByRole('radio', { name: '深色' })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: '跟随系统' }))
    expect(onValueChange).not.toHaveBeenCalled()
  })
})

describe('SegmentedControl 视觉契约（照截图，与 Tabs 的 accent 实心刻意区分）', () => {
  it('容器内凹底 + 细边框；段未选透明边框、选中凸起 surface + border-strong', () => {
    renderControl({ value: 'light' })
    const group = screen.getByRole('radiogroup', { name: '主题' })
    expect(group).toHaveClass(
      'inline-flex',
      'rounded-md',
      'border-border',
      'bg-sidebar',
      'p-0.5',
      // 容器上不允许出现 accent 染色（那条语言归 Tabs）
    )
    // 用词界匹配：只禁 bg-accent 本身，不误伤 bg-accent-soft（focus ring 用）
    expect(group.className).not.toMatch(/(^|\s)bg-accent(\s|$)/)

    const checked = screen.getByRole('radio', { name: '浅色' })
    expect(checked).toHaveClass(
      'border',
      'border-transparent',
      'data-[state=checked]:bg-surface',
      'data-[state=checked]:border-border-strong',
      'data-[state=checked]:text-fg',
      'text-fg-muted',
    )
    expect(checked).toHaveAttribute('data-state', 'checked')
  })

  it('图标节点真的进了 DOM（aria-hidden，不参与可访问名）', () => {
    renderControl({ value: 'light' })
    const light = screen.getByRole('radio', { name: '浅色' })
    const svg = light.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
  })

  it('className 只追加布局类，不丢容器基类', () => {
    render(<SegmentedControl aria-label="主题" className="ml-auto" />)
    const group = screen.getByRole('radiogroup', { name: '主题' })
    expect(group).toHaveClass('ml-auto', 'bg-sidebar', 'p-0.5')
  })
})

describe('SegmentedControl 图标告警（纯图标段需要可访问名）', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('纯图标段缺 aria-label → 开发环境 warn 且带上 value', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <SegmentedControl aria-label="布局" defaultValue="grid">
        <SegmentedControlItem value="grid" icon={<IconSun size={16} />} />
      </SegmentedControl>,
    )
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('[SegmentedControl]')
    expect(warn.mock.calls[0]?.[1]).toBe('grid')
  })

  it('有 aria-label 时不告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <SegmentedControl aria-label="布局" defaultValue="grid">
        <SegmentedControlItem value="grid" aria-label="网格" icon={<IconSun size={16} />} />
      </SegmentedControl>,
    )
    expect(warn).not.toHaveBeenCalled()
  })

  it('纯文案段（无图标）不告警——文字本身就是名称', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    renderControl({ value: 'light' })
    expect(warn).not.toHaveBeenCalled()
  })

  it('生产环境（DEV=false）静默：不打断渲染', () => {
    vi.stubEnv('DEV', false)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <SegmentedControl aria-label="布局" defaultValue="grid">
        <SegmentedControlItem value="grid" icon={<IconSun size={16} />} />
      </SegmentedControl>,
    )
    expect(warn).not.toHaveBeenCalled()
    expect(screen.getByRole('radio')).toBeInTheDocument()
  })
})
