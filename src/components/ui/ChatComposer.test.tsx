import type { ComponentProps } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChatComposer } from './ChatComposer'

type ComposerProps = ComponentProps<typeof ChatComposer>

function renderComposer(props: Partial<ComposerProps> = {}) {
  const onSubmit = vi.fn()
  const onValueChange = vi.fn()
  const utils = render(
    <ChatComposer
      value="hello"
      onValueChange={onValueChange}
      onSubmit={onSubmit}
      {...props}
    />,
  )
  return { ...utils, onSubmit, onValueChange }
}

describe('ChatComposer 聊天输入件', () => {
  it('Enter 提交 trim 后文本', () => {
    const { onSubmit } = renderComposer({ value: '  hello  ' })
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith('hello')
  })

  it('点击发送同样提交 trim 后文本', () => {
    const { onSubmit } = renderComposer({ value: '  hello  ' })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))
    expect(onSubmit).toHaveBeenCalledWith('hello')
  })

  it('Shift+Enter 不触发提交', () => {
    const { onSubmit } = renderComposer()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', shiftKey: true })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('IME 合成中（isComposing）不触发提交', () => {
    const { onSubmit } = renderComposer()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', isComposing: true })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('空白串不触发提交，发送按钮禁用', () => {
    const { onSubmit } = renderComposer({ value: '   ' })
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled()
  })

  it('busy 时 Enter 仍触发提交（排队 / 命令语义由消费方决定），按钮为「停止」', () => {
    const { onSubmit } = renderComposer({ busy: true, value: '/remember x' })
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledWith('/remember x')
    expect(screen.queryByRole('button', { name: '发送' })).toBeNull()
    expect(screen.getByRole('button', { name: '停止' })).toBeEnabled()
  })

  it('busy 时显示「停止」替代「发送」，点击调 onStop', () => {
    const onStop = vi.fn()
    renderComposer({ busy: true, onStop })
    expect(screen.queryByRole('button', { name: '发送' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '停止' }))
    expect(onStop).toHaveBeenCalledTimes(1)
  })

  it('labels 覆盖默认文案；按钮为 icon-only（aria-label 提供名称、无文字节点）', () => {
    renderComposer({ labels: { send: 'Send' } })
    const send = screen.getByRole('button', { name: 'Send' })
    expect(send).toBeInTheDocument()
    expect(send).toHaveTextContent('')

    renderComposer({ busy: true, labels: { stop: 'Stop' } })
    const stop = screen.getByRole('button', { name: 'Stop' })
    expect(stop).toBeInTheDocument()
    expect(stop).toHaveTextContent('')
  })

  it('hint 渲染在输入框下方', () => {
    renderComposer({ hint: <span>Enter 发送，Shift+Enter 换行</span> })
    expect(screen.getByText('Enter 发送，Shift+Enter 换行')).toBeInTheDocument()
  })

  it('disabled 透传 textarea 与按钮，Enter 不触发', () => {
    const { onSubmit } = renderComposer({ disabled: true })
    expect(screen.getByRole('textbox')).toBeDisabled()
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('textareaProps 透传 aria-label / id / autoFocus', () => {
    renderComposer({ textareaProps: { 'aria-label': '消息输入', id: 'composer', autoFocus: true } })
    const textarea = screen.getByLabelText('消息输入')
    expect(textarea).toHaveAttribute('id', 'composer')
    expect(textarea).toHaveFocus()
  })

  it('textareaProps.className 与内置布局类合并', () => {
    renderComposer({ textareaProps: { className: 'font-mono' } })
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass('field-sizing-content', 'min-h-[90px]', 'max-h-[150px]', 'font-mono')
    expect(textarea).not.toHaveClass('flex-1', 'min-h-11', 'max-h-48')
  })

  it('默认 rows=2（minRows 默认 2）', () => {
    renderComposer()
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '2')
  })

  it('minRows/maxRows 换档：类名与 rows 随 props 变化', () => {
    renderComposer({ minRows: 3, maxRows: 7 })
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('rows', '3')
    expect(textarea).toHaveClass('min-h-[110px]', 'max-h-[190px]')
    expect(textarea).not.toHaveClass('min-h-[90px]', 'max-h-[150px]')
  })

  it('越界行数走内联 style：minRows=20 → minHeight 450px，无 min-h-[ 类', () => {
    renderComposer({ minRows: 20 })
    const textarea = screen.getByRole('textbox')
    expect(textarea.style.minHeight).toBe('450px')
    expect(textarea.className).not.toMatch(/min-h-\[/)
  })

  it('结构：发送按钮与 textarea 同属 relative 容器，按钮 absolute 右下、内含 aria-hidden 图标', () => {
    renderComposer()
    const textarea = screen.getByRole('textbox')
    const button = screen.getByRole('button', { name: '发送' })
    expect(button.parentElement).toBe(textarea.parentElement)
    expect(textarea.parentElement).toHaveClass('relative')
    expect(button).toHaveClass('absolute', 'bottom-2', 'right-2', 'rounded-full')
    const svg = button.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
  })

  it('busy 按钮为「停止」icon-only：aria-label 名称、内含实心方块（rect）、无文字', () => {
    renderComposer({ busy: true })
    const button = screen.getByRole('button', { name: '停止' })
    expect(button).toHaveTextContent('')
    expect(button.querySelector('rect')).not.toBeNull()
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('button', { name: '发送' })).toBeNull()
  })

  it('不设默认 aria-label（由消费方经 textareaProps 提供）', () => {
    renderComposer()
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-label')
  })

  it('受控：输入变化调用 onValueChange', () => {
    const { onValueChange } = renderComposer()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'next' } })
    expect(onValueChange).toHaveBeenCalledWith('next')
  })

  it('不传 accessory：textarea 仍为 pr-12，relative 容器只有 textarea 与按钮两个子元素', () => {
    renderComposer()
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass('pr-12')
    expect(textarea).not.toHaveClass('pr-20')

    // relative 容器的子元素固定为 [textarea, 按钮]：不传 accessory 时不插入任何容器（0.8.0 等价）
    const relative = textarea.parentElement as HTMLElement
    expect(relative).toHaveClass('relative')
    expect(Array.from(relative.children)).toEqual([
      textarea,
      screen.getByRole('button', { name: '发送' }),
    ])
  })

  it('传 accessory：内容渲染在 absolute bottom-2 right-12 容器内，textarea 切到 pr-20', () => {
    renderComposer({ accessory: <span data-testid="accessory">72%</span> })
    const accessory = screen.getByTestId('accessory')
    expect(accessory).toBeInTheDocument()

    const slot = accessory.parentElement as HTMLElement
    expect(slot).toHaveClass('absolute', 'bottom-2', 'right-12', 'flex', 'items-center')

    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass('pr-20')
    expect(textarea).not.toHaveClass('pr-12')
  })

  it('accessory 容器在发送按钮之前（DOM 顺序保证遮挡，不靠 z-index）', () => {
    renderComposer({ accessory: <span data-testid="accessory">72%</span> })
    const textarea = screen.getByRole('textbox')
    const relative = textarea.parentElement as HTMLElement
    const slot = screen.getByTestId('accessory').parentElement as HTMLElement
    const button = screen.getByRole('button', { name: '发送' })

    const children = Array.from(relative.children)
    expect(children.indexOf(slot)).toBeGreaterThan(-1)
    expect(children.indexOf(slot)).toBeLessThan(children.indexOf(button))
    // DOCUMENT_POSITION_FOLLOWING(4)：button 在 slot 之后
    expect(slot.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
