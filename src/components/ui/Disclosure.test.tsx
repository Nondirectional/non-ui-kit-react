import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Disclosure } from './Disclosure'

function renderDisclosure(props: Record<string, unknown> = {}) {
  return render(
    <Disclosure summary="工具调用详情" {...props}>
      <p>内容正文</p>
    </Disclosure>,
  )
}

describe('Disclosure 展开状态', () => {
  it('默认收起：details 无 open 属性，内容仍在 DOM 内', () => {
    const { container } = renderDisclosure()
    const details = container.querySelector('details')!
    expect(details).not.toHaveAttribute('open')
    expect(screen.getByText('内容正文')).toBeInTheDocument()
  })

  it('defaultOpen 非受控初始展开', () => {
    const { container } = renderDisclosure({ defaultOpen: true })
    expect(container.querySelector('details')).toHaveAttribute('open')
  })

  it('非受控：toggle 事件切换内部状态并回调', () => {
    const onOpenChange = vi.fn()
    const { container } = renderDisclosure({ onOpenChange })
    const details = container.querySelector('details')!
    details.open = true
    fireEvent(details, new Event('toggle', { bubbles: true }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(details).toHaveAttribute('open')
  })

  it('受控：open=false 时 toggle 只回调，不自行改状态', () => {
    const onOpenChange = vi.fn()
    const { container } = renderDisclosure({ open: false, onOpenChange })
    const details = container.querySelector('details')!
    details.open = true
    fireEvent(details, new Event('toggle', { bubbles: true }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it('受控：open=true 时渲染展开', () => {
    const { container } = renderDisclosure({ open: true })
    expect(container.querySelector('details')).toHaveAttribute('open')
  })
})

describe('Disclosure 结构与样式', () => {
  it('渲染 summary 与右侧 actions 槽', () => {
    render(
      <Disclosure summary="详情" actions={<button>复制</button>}>
        内容
      </Disclosure>,
    )
    expect(screen.getByText('详情')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '复制' })).toBeInTheDocument()
  })

  it('card 变体带描边外壳，plain 无外壳', () => {
    const { container: card } = render(
      <Disclosure summary="卡片" variant="card">
        内容
      </Disclosure>,
    )
    expect(card.querySelector('details')).toHaveClass('rounded-md', 'border', 'border-border', 'bg-surface', 'shadow-card')
    const { container: plain } = render(
      <Disclosure summary="裸面板">
        内容
      </Disclosure>,
    )
    expect(plain.querySelector('details')).not.toHaveClass('border-border', 'shadow-card')
  })

  it('className / contentClassName 追加不丢基础类', () => {
    const { container } = renderDisclosure({ className: 'mt-2', contentClassName: 'text-xs' })
    expect(container.querySelector('details')).toHaveClass('mt-2', 'group')
    expect(container.querySelector('details > div')).toHaveClass('text-xs')
  })
})
