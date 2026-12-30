import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ToolCall, type ToolCallProps } from './ToolCall'
import type { ToolCallStatus } from '../../chat/streamReducer'

const STATUSES: ToolCallStatus[] = [
  'input-streaming',
  'running',
  'approval-requested',
  'denied',
  'done',
  'error',
]

const VARIANT_CLASSES: Record<ToolCallStatus, string> = {
  'input-streaming': 'bg-accent-soft',
  running: 'bg-accent-soft',
  'approval-requested': 'bg-warning-soft',
  denied: 'bg-surface-hover',
  done: 'bg-success-soft',
  error: 'bg-danger-soft',
}

const LABELS: Record<ToolCallStatus, string> = {
  'input-streaming': '参数生成中',
  running: '执行中',
  'approval-requested': '待确认',
  denied: '已拒绝',
  done: '已完成',
  error: '失败',
}

function renderToolCall(props: Partial<ToolCallProps> = {}) {
  return render(<ToolCall toolName="search_docs" status="done" {...props} />)
}

function toggle(container: HTMLElement) {
  const details = container.querySelector('details')!
  details.open = !details.open
  fireEvent(details, new Event('toggle', { bubbles: true }))
}

describe('ToolCall 6 态徽标与文案', () => {
  it.each(STATUSES)('status=%s 显示对应中文文案与语义变体（含圆点）', (status) => {
    const { container } = renderToolCall({ status, defaultOpen: true })
    expect(screen.getByText(LABELS[status])).toBeInTheDocument()
    expect(container.querySelector('details')).toHaveClass('bg-surface', 'border-border', 'shadow-card')
    const badge = screen.getByText(LABELS[status])
    expect(badge).toHaveClass(VARIANT_CLASSES[status])
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('statusLabels 只覆盖一个状态，其余保留默认文案', () => {
    renderToolCall({ status: 'running', labels: { statusLabels: { running: '工具排队中' } } })
    expect(screen.getByText('工具排队中')).toBeInTheDocument()
    renderToolCall({ status: 'done', labels: { statusLabels: { running: '工具排队中' } } })
    expect(screen.getByText('已完成')).toBeInTheDocument()
  })

  it('parameters / result 标签可覆盖', () => {
    renderToolCall({
      status: 'done',
      input: { q: 'token' },
      output: { hits: 1 },
      labels: { parameters: '入参', result: '出参' },
      defaultOpen: true,
    })
    expect(screen.getByText('入参')).toBeInTheDocument()
    expect(screen.getByText('出参')).toBeInTheDocument()
  })
})

describe('ToolCall 展开与 body 内容', () => {
  it('默认收起，defaultOpen 展开，受控 open 只回调 onOpenChange', () => {
    const { container, rerender } = renderToolCall()
    expect(container.querySelector('details')).not.toHaveAttribute('open')
    toggle(container)
    expect(container.querySelector('details')).toHaveAttribute('open')

    const onOpenChange = vi.fn()
    const controlled = renderToolCall({ open: false, onOpenChange })
    toggle(controlled.container)
    expect(onOpenChange).toHaveBeenCalledWith(true)
    controlled.rerender(<ToolCall toolName="search_docs" status="done" open={true} onOpenChange={onOpenChange} />)
    expect(controlled.container.querySelector('details')).toHaveAttribute('open')
    rerender(<ToolCall toolName="search_docs" status="done" defaultOpen />)
    expect(container.querySelector('details')).toHaveAttribute('open')
  })

  it('input-streaming 原样渲染 inputText，不二次 JSON.stringify', () => {
    const { container } = renderToolCall({
      status: 'input-streaming',
      inputText: '{"q":"tok',
      defaultOpen: true,
    })
    expect(container.querySelector('pre')).toHaveTextContent('{"q":"tok')
    expect(container.querySelector('pre')).toHaveClass('shadow-inset')
    expect(container.querySelector('pre')?.textContent).not.toContain('\\"')
  })

  it('input-streaming 且 inputText 为空时显示「参数生成中…」', () => {
    renderToolCall({ status: 'input-streaming', defaultOpen: true })
    expect(screen.getByText('参数生成中…')).toBeInTheDocument()
  })

  it('input 与 done 的 output 走 JsonView 展示', () => {
    const { container } = renderToolCall({
      status: 'done',
      input: { q: 'token' },
      output: { hits: 2 },
      defaultOpen: true,
    })
    expect(container.querySelectorAll('pre')).toHaveLength(2)
    expect(container.querySelectorAll('pre')[0]).toHaveTextContent('"q": "token"')
    expect(container.querySelectorAll('pre')[1]).toHaveTextContent('"hits": 2')
  })

  it('error 状态且有 errorText 时显示 role=alert 错误块', () => {
    renderToolCall({ status: 'error', errorText: '工具超时', defaultOpen: true })
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('工具超时')
    expect(alert).toHaveClass('text-danger', 'shadow-inset')
  })

  it('children 存在时替换默认 body，折叠行仍显示工具名与状态', () => {
    renderToolCall({
      status: 'done',
      input: { q: 'token' },
      output: { hits: 2 },
      defaultOpen: true,
      children: <div>自定义结果卡片</div>,
    })
    expect(screen.getByText('自定义结果卡片')).toBeInTheDocument()
    expect(screen.queryByText('参数')).not.toBeInTheDocument()
    expect(screen.queryByText('结果')).not.toBeInTheDocument()
    expect(screen.getByText('search_docs')).toBeInTheDocument()
    expect(screen.getByText('已完成')).toBeInTheDocument()
  })

  it('循环引用对象传给 input 不崩（JsonView 自带降级）', () => {
    const circular: Record<string, unknown> = {}
    circular.self = circular
    renderToolCall({ status: 'running', input: circular, defaultOpen: true })
    expect(screen.getByText('参数')).toBeInTheDocument()
  })

  it('长工具名与长摘要 chip 窄屏可截断，className 追加不丢基础类', () => {
    const { container } = renderToolCall({
      toolName: 'a'.repeat(80),
      summary: 'b'.repeat(80),
      className: 'mt-2',
    })
    expect(container.querySelector('details')).toHaveClass('mt-2', 'min-w-0', 'group')
    expect(container.querySelectorAll('.truncate').length).toBeGreaterThanOrEqual(2)
  })
})
