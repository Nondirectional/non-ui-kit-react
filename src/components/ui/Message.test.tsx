import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Message } from './Message'

describe('Message', () => {
  it('user 靠右限宽气泡，data-from=user', () => {
    const { container } = render(<Message from="user">你好</Message>)
    const root = container.firstElementChild!
    expect(root).toHaveAttribute('data-from', 'user')
    expect(root).toHaveClass('items-end')
    expect(root.querySelector('div')).toHaveClass('max-w-[85%]', 'bg-accent-soft', 'rounded-lg')
    expect(screen.getByText('你好')).toBeInTheDocument()
  })

  it('assistant 通栏不限窄宽，不加气泡底', () => {
    const { container } = render(<Message from="assistant">长表格与代码块正文</Message>)
    const root = container.firstElementChild!
    expect(root).toHaveAttribute('data-from', 'assistant')
    expect(root).toHaveClass('items-stretch')
    expect(root.querySelector('div')).toHaveClass('w-full', 'min-w-0')
    expect(root.querySelector('div')).not.toHaveClass('bg-accent-soft')
  })

  it('system 居中弱提示', () => {
    const { container } = render(<Message from="system">会话已开始</Message>)
    const root = container.firstElementChild!
    expect(root).toHaveAttribute('data-from', 'system')
    expect(root).toHaveClass('items-center')
    expect(root.querySelector('div')).toHaveClass('bg-surface-hover', 'text-fg-muted')
  })

  it('header 与 actions 分列正文上下，actions 内按钮键盘可达', () => {
    render(
      <Message
        from="assistant"
        header={<span>模型名 · 12:00</span>}
        actions={<button type="button">复制</button>}
      >
        正文
      </Message>,
    )
    expect(screen.getByText('模型名 · 12:00')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '复制' })).toBeInTheDocument()
    screen.getByRole('button', { name: '复制' }).focus()
    expect(screen.getByRole('button', { name: '复制' })).toHaveFocus()
  })

  it('className 追加不丢基础类', () => {
    const { container } = render(<Message from="user" className="mt-2">你好</Message>)
    expect(container.firstElementChild).toHaveClass('mt-2', 'min-w-0', 'items-end')
  })
})
