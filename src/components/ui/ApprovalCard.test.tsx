import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApprovalCard, type ApprovalCardProps } from './ApprovalCard'

function renderCard(props: Partial<ApprovalCardProps> = {}) {
  return render(<ApprovalCard status="approval-requested" {...props} />)
}

describe('ApprovalCard 审批请求与回执', () => {
  it('request 态显示标题、徽标、说明、命令与详情，以及按钮组', () => {
    const onApprove = vi.fn()
    const onAlwaysApprove = vi.fn()
    const onDeny = vi.fn()
    renderCard({
      title: '删除文件',
      description: '即将删除临时缓存文件',
      command: 'rm -rf /tmp/old-cache.log',
      details: <span>影响 1 个文件</span>,
      onApprove,
      onAlwaysApprove,
      onDeny,
    })
    expect(screen.getByText('删除文件')).toBeInTheDocument()
    expect(screen.getByText('等待确认')).toBeInTheDocument()
    expect(screen.getByText('即将删除临时缓存文件')).toBeInTheDocument()
    expect(screen.getByText('rm -rf /tmp/old-cache.log')).toBeInTheDocument()
    expect(screen.getByText('影响 1 个文件')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '允许本次' }))
    fireEvent.click(screen.getByRole('button', { name: '总是允许' }))
    fireEvent.click(screen.getByRole('button', { name: '拒绝' }))
    expect(onApprove).toHaveBeenCalledTimes(1)
    expect(onAlwaysApprove).toHaveBeenCalledTimes(1)
    expect(onDeny).toHaveBeenCalledTimes(1)
  })

  it('默认标题与不传 onAlwaysApprove 时不渲染「总是允许」按钮', () => {
    renderCard({ onApprove: vi.fn(), onDeny: vi.fn() })
    expect(screen.getByText('执行确认')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '允许本次' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '拒绝' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '总是允许' })).not.toBeInTheDocument()
  })

  it.each([
    ['running', '已允许，执行中', 'bg-accent-soft'],
    ['done', '已完成', 'bg-success-soft'],
    ['denied', '已拒绝', 'bg-danger-soft'],
  ] as const)('status=%s 隐藏按钮并显示回执文案与语义徽标', (status, receipt, variant) => {
    const { container } = renderCard({
      status,
      command: 'rm -rf /tmp/old-cache.log',
      onApprove: vi.fn(),
      onDeny: vi.fn(),
    })
    expect(screen.getAllByText(receipt)).toHaveLength(2) // 徽标 + 回执行
    expect(screen.queryByRole('button', { name: '允许本次' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '拒绝' })).not.toBeInTheDocument()
    expect(screen.getByText('rm -rf /tmp/old-cache.log')).toBeInTheDocument() // 审计信息保留
    expect(container.querySelector('[tabindex="-1"]')).toBeInTheDocument()
    expect(container.firstElementChild).toHaveClass('shadow-card')
    expect(container.querySelector('[tabindex="-1"]')).toHaveClass('focus-visible:ring-focus')
    expect(screen.getAllByText(receipt)[0]).toHaveClass(variant)
  })

  it('labels 可覆盖默认文案（含回执文案）', () => {
    renderCard({
      status: 'denied',
      labels: { title: '危险操作', deniedReceipt: '用户已驳回' },
    })
    expect(screen.getByText('危险操作')).toBeInTheDocument()
    expect(screen.getAllByText('用户已驳回')).toHaveLength(2)
  })

  it('className 追加不丢基础类，长命令使用等宽换行布局', () => {
    const { container } = renderCard({ command: 'x'.repeat(120), className: 'mt-2' })
    expect(container.firstElementChild).toHaveClass('mt-2', 'min-w-0', 'bg-surface', 'shadow-raised')
    expect(container.querySelector('pre')).toHaveClass('break-all', 'overflow-auto', 'shadow-inset')
  })
})

describe('ApprovalCard 焦点语义', () => {
  it('用户点击按钮导致状态离开 request 时，焦点移到回执容器而不是 body', () => {
    const onApprove = vi.fn()
    const { container, rerender } = renderCard({ onApprove })
    fireEvent.click(screen.getByRole('button', { name: '允许本次' }))
    rerender(<ApprovalCard status="running" onApprove={onApprove} />)
    const receipt = container.querySelector('[tabindex="-1"]')!
    expect(receipt).toHaveFocus()
    expect(document.body).not.toHaveFocus()
  })

  it('用户点击拒绝后切到 denied 回执同样恢复焦点', () => {
    const onDeny = vi.fn()
    const { container, rerender } = renderCard({ onDeny })
    fireEvent.click(screen.getByRole('button', { name: '拒绝' }))
    rerender(<ApprovalCard status="denied" onDeny={onDeny} />)
    expect(container.querySelector('[tabindex="-1"]')).toHaveFocus()
  })

  it('外部流式推送改变 status 时不抢当前输入框焦点', () => {
    const { container, rerender } = renderCard({})
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()
    expect(input).toHaveFocus()

    rerender(<ApprovalCard status="done" />)
    expect(input).toHaveFocus()
    expect(container.querySelector('[tabindex="-1"]')).not.toHaveFocus()
    input.remove()
  })

  it('点击按钮但 status 尚未变化时不会移动焦点', () => {
    renderCard({ onApprove: vi.fn() })
    const button = screen.getByRole('button', { name: '允许本次' })
    button.focus()
    fireEvent.click(button)
    expect(button).toHaveFocus()
  })
})
