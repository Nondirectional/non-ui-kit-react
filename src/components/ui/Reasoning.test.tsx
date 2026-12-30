import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Reasoning, type ReasoningProps } from './Reasoning'

function renderReasoning(props: Partial<ReasoningProps> = {}) {
  return render(
    <Reasoning {...props}>
      <p>思考正文</p>
    </Reasoning>,
  )
}

function userToggle(container: HTMLElement, nextOpen: boolean) {
  const details = container.querySelector('details')!
  details.open = nextOpen
  fireEvent(details, new Event('toggle', { bubbles: true }))
}

function isOpen(container: HTMLElement) {
  return container.querySelector('details')?.hasAttribute('open') ?? false
}

describe('Reasoning 展开状态机（用户优先）', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('默认收起，显示「思考过程」；未流式过不显示耗时，正文仍在 DOM', () => {
    const { container } = renderReasoning()
    expect(isOpen(container)).toBe(false)
    expect(screen.getByText('思考过程')).toBeInTheDocument()
    expect(screen.getByText('思考正文')).toBeInTheDocument()
    expect(screen.queryByText(/已思考/)).not.toBeInTheDocument()
  })

  it('isStreaming false → true 自动展开一次，重复渲染不重置用户手动收起', () => {
    const onOpenChange = vi.fn()
    const { container, rerender } = renderReasoning({ onOpenChange })
    rerender(
      <Reasoning isStreaming onOpenChange={onOpenChange}>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(isOpen(container)).toBe(true)
    expect(screen.getByText('正在思考…')).toBeInTheDocument()
    expect(onOpenChange).toHaveBeenCalledWith(true)

    userToggle(container, false)
    expect(isOpen(container)).toBe(false)
    rerender(
      <Reasoning isStreaming onOpenChange={onOpenChange}>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(isOpen(container)).toBe(false)
    act(() => vi.advanceTimersByTime(3000))
    expect(isOpen(container)).toBe(false)
  })

  it('isStreaming true → false：仅自动展开的块延迟 autoCloseDelay 后收起', () => {
    const onOpenChange = vi.fn()
    const { container, rerender } = renderReasoning({ autoCloseDelay: 800, onOpenChange })
    rerender(
      <Reasoning isStreaming autoCloseDelay={800} onOpenChange={onOpenChange}>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(isOpen(container)).toBe(true)
    rerender(
      <Reasoning autoCloseDelay={800} onOpenChange={onOpenChange}>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(isOpen(container)).toBe(true)
    act(() => vi.advanceTimersByTime(799))
    expect(isOpen(container)).toBe(true)
    act(() => vi.advanceTimersByTime(1))
    expect(isOpen(container)).toBe(false)
    expect(screen.getByText('思考过程')).toBeInTheDocument()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('autoClose=false 或 defaultOpen 非自动展开时不延迟收起', () => {
    const { container, rerender } = renderReasoning({ autoClose: false })
    rerender(
      <Reasoning isStreaming autoClose={false}>
        <p>思考正文</p>
      </Reasoning>,
    )
    rerender(
      <Reasoning autoClose={false}>
        <p>思考正文</p>
      </Reasoning>,
    )
    act(() => vi.advanceTimersByTime(3000))
    expect(isOpen(container)).toBe(true)

    const manual = renderReasoning({ defaultOpen: false })
    manual.rerender(
      <Reasoning defaultOpen={false} isStreaming>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(isOpen(manual.container)).toBe(true)
    userToggle(manual.container, false)
    manual.rerender(
      <Reasoning defaultOpen={false}>
        <p>思考正文</p>
      </Reasoning>,
    )
    act(() => vi.advanceTimersByTime(3000))
    expect(isOpen(manual.container)).toBe(false)
  })

  it('挂载即 isStreaming 且未传 defaultOpen 视为自动展开，流结束后可延迟收起', () => {
    const { container, rerender } = renderReasoning({ isStreaming: true })
    expect(isOpen(container)).toBe(true)
    rerender(
      <Reasoning>
        <p>思考正文</p>
      </Reasoning>,
    )
    act(() => vi.advanceTimersByTime(1000))
    expect(isOpen(container)).toBe(false)
  })

  it('自动展开后用户手动收起，待执行定时器不得再改展开态', () => {
    const onOpenChange = vi.fn()
    const { container, rerender } = renderReasoning({ onOpenChange, autoCloseDelay: 500 })
    rerender(
      <Reasoning isStreaming onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    userToggle(container, false)
    rerender(
      <Reasoning onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    act(() => vi.advanceTimersByTime(1000))
    expect(isOpen(container)).toBe(false)
    expect(onOpenChange).toHaveBeenCalledTimes(2) // 自动展开 + 用户收起
  })

  it('延迟等待期间用户手动展开/收起会取消待执行自动收起', () => {
    const onOpenChange = vi.fn()
    const { container, rerender } = renderReasoning({ onOpenChange, autoCloseDelay: 500 })
    rerender(
      <Reasoning isStreaming onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    rerender(
      <Reasoning onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    userToggle(container, false) // 延迟期间用户手动收起，取消待执行定时器
    userToggle(container, true) // 随后用户再次点开，不应被自动收起
    act(() => vi.advanceTimersByTime(1000))
    expect(isOpen(container)).toBe(true)
    expect(onOpenChange).toHaveBeenCalledTimes(3)
  })

  it('受控 open：只发自动展开/收起请求，不私自改状态', () => {
    const onOpenChange = vi.fn()
    const { container, rerender } = renderReasoning({ open: false, onOpenChange })
    rerender(
      <Reasoning open={false} isStreaming onOpenChange={onOpenChange}>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(isOpen(container)).toBe(false)
    expect(onOpenChange).toHaveBeenCalledWith(true)

    rerender(
      <Reasoning open={true} isStreaming onOpenChange={onOpenChange}>
        <p>思考正文</p>
      </Reasoning>,
    )
    rerender(
      <Reasoning open={true} onOpenChange={onOpenChange}>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(isOpen(container)).toBe(true)
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    act(() => vi.advanceTimersByTime(3000))
    expect(isOpen(container)).toBe(true)
  })

  it('卸载或 isStreaming 再次变 true 时清理待执行定时器', () => {
    const onOpenChange = vi.fn()
    const first = renderReasoning({ onOpenChange, autoCloseDelay: 500 })
    first.rerender(
      <Reasoning isStreaming onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    first.rerender(
      <Reasoning onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    first.unmount()
    act(() => vi.advanceTimersByTime(1000))
    expect(onOpenChange).not.toHaveBeenLastCalledWith(false)

    const second = renderReasoning({ onOpenChange, autoCloseDelay: 500 })
    second.rerender(
      <Reasoning isStreaming onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    second.rerender(
      <Reasoning onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    second.rerender(
      <Reasoning isStreaming onOpenChange={onOpenChange} autoCloseDelay={500}>
        <p>思考正文</p>
      </Reasoning>,
    )
    act(() => vi.advanceTimersByTime(1000))
    expect(isOpen(second.container)).toBe(true)
  })
})

describe('Reasoning 耗时、文案与样式', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('duration 外部传入优先，formatDuration 与 labels 可覆盖', () => {
    renderReasoning({
      isStreaming: true,
      duration: 12,
      formatDuration: (s) => `${s}s`,
      labels: { streaming: '检索中' },
    })
    expect(screen.getByText('检索中')).toBeInTheDocument()
    expect(screen.getByText('12s')).toBeInTheDocument()
  })

  it('未传 duration 时在 streaming 期间按秒累加并在流结束后保留', () => {
    const { rerender } = renderReasoning({ isStreaming: true })
    expect(screen.getByText('已思考 0 秒')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(2300))
    expect(screen.getByText('已思考 2 秒')).toBeInTheDocument()
    rerender(
      <Reasoning>
        <p>思考正文</p>
      </Reasoning>,
    )
    expect(screen.getByText('已思考 2 秒')).toBeInTheDocument()
  })

  it('variant 与 className 透传不丢基础类', () => {
    const { container } = renderReasoning({ variant: 'card', className: 'mt-2' })
    expect(container.querySelector('details')).toHaveClass('mt-2', 'group', 'rounded-md', 'border-border', 'shadow-card')
  })
})
