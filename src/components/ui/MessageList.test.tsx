import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MessageList } from './MessageList'
import { Message } from './Message'

const scrollTo = vi.spyOn(Element.prototype, 'scrollTo')

function setGeometry(
  el: Element,
  geometry: { scrollHeight: number; scrollTop: number; clientHeight: number },
) {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: geometry.scrollHeight })
  Object.defineProperty(el, 'scrollTop', { configurable: true, value: geometry.scrollTop })
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: geometry.clientHeight })
}

describe('MessageList', () => {
  it('滚动容器带 role=log 与默认/自定义 aria-label', () => {
    const { rerender } = render(
      <MessageList>
        <Message from="user">你好</Message>
      </MessageList>,
    )
    expect(screen.getByRole('log', { name: '消息列表' })).toBeInTheDocument()
    rerender(
      <MessageList aria-label="客服对话">
        <Message from="user">你好</Message>
      </MessageList>,
    )
    expect(screen.getByRole('log', { name: '客服对话' })).toBeInTheDocument()
  })

  it('空列表渲染 empty 插槽，不传则只有空容器', () => {
    const { rerender, container } = render(<MessageList empty={<p>暂无消息</p>} />)
    expect(screen.getByText('暂无消息')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '回到底部' })).not.toBeInTheDocument()
    rerender(<MessageList />)
    expect(container.querySelectorAll('p')).toHaveLength(0)
  })

  it('向上滚动后显示「回到底部」，点击以 smooth 贴底并恢复跟随', () => {
    scrollTo.mockClear()
    render(
      <MessageList>
        <Message from="assistant">回答</Message>
      </MessageList>,
    )
    const log = screen.getByRole('log')
    expect(screen.queryByRole('button', { name: '回到底部' })).not.toBeInTheDocument()
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })

    setGeometry(log, { scrollHeight: 800, scrollTop: 100, clientHeight: 400 })
    fireEvent.scroll(log)
    const button = screen.getByRole('button', { name: '回到底部' })
    expect(button).toBeInTheDocument()
    expect(button.parentElement).toHaveClass('justify-end', 'pr-3')
    expect(button).toHaveClass('shadow-card')
    expect(button).not.toHaveClass('shadow-sm')

    fireEvent.click(button)
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 800, behavior: 'smooth' })
    expect(screen.queryByRole('button', { name: '回到底部' })).not.toBeInTheDocument()
  })

  it('labels.scrollToBottom 覆盖默认按钮文案', () => {
    render(
      <MessageList labels={{ scrollToBottom: '跳到最新' }}>
        <Message from="assistant">回答</Message>
      </MessageList>,
    )
    const log = screen.getByRole('log')
    setGeometry(log, { scrollHeight: 800, scrollTop: 100, clientHeight: 400 })
    fireEvent.scroll(log)
    expect(screen.getByRole('button', { name: '跳到最新' })).toBeInTheDocument()
  })

  it('deps 变化时处于跟随态以 auto 贴底，滚离后不触发', () => {
    scrollTo.mockClear()
    const { rerender } = render(
      <MessageList deps={[1]}>
        <Message from="assistant">回答 1</Message>
      </MessageList>,
    )
    const log = screen.getByRole('log')
    setGeometry(log, { scrollHeight: 800, scrollTop: 0, clientHeight: 600 })
    rerender(
      <MessageList deps={[2]}>
        <Message from="assistant">回答 2</Message>
      </MessageList>,
    )
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 800, behavior: 'auto' })

    setGeometry(log, { scrollHeight: 800, scrollTop: 100, clientHeight: 400 })
    fireEvent.scroll(log)
    scrollTo.mockClear()
    rerender(
      <MessageList deps={[3]}>
        <Message from="assistant">回答 3</Message>
      </MessageList>,
    )
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('className 追加不丢基础类', () => {
    const { container } = render(<MessageList className="h-96" />)
    expect(container.firstElementChild).toHaveClass('h-96', 'relative', 'min-w-0')
  })
})
