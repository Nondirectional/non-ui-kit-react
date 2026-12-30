import type { ClipboardEvent, ComponentProps, DragEvent } from 'react'
import { createEvent, fireEvent, render, screen } from '@testing-library/react'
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

  it.each(['', ' \n\t ', '  hello  '])('有附件时点击与 Enter 各提交一次 trim 后的正文 %j', (value) => {
    const { onSubmit } = renderComposer({ value, hasAttachments: true })
    const send = screen.getByRole('button', { name: '发送' })
    expect(send).toBeEnabled()
    fireEvent.click(send)
    expect(onSubmit.mock.calls).toEqual([[value.trim()]])
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onSubmit.mock.calls).toEqual([[value.trim()], [value.trim()]])
  })

  it('仅提供附件插槽或移除最后一个附件后，空正文不能提交', () => {
    const props = { value: '', attachments: <span>添加附件</span>, onSubmit: vi.fn(), onValueChange: vi.fn() }
    const { rerender } = render(<ChatComposer {...props} />)
    const send = screen.getByRole('button', { name: '发送' })
    expect(send).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    rerender(<ChatComposer {...props} hasAttachments />)
    expect(send).toBeEnabled()
    rerender(<ChatComposer {...props} hasAttachments={false} />)
    expect(send).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(props.onSubmit).not.toHaveBeenCalled()
  })

  it('纯附件时 Shift+Enter 和输入法确认保留默认行为', () => {
    const { onSubmit } = renderComposer({ value: '', hasAttachments: true })
    const textarea = screen.getByRole('textbox')
    expect(fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true })).toBe(true)
    expect(fireEvent.keyDown(textarea, { key: 'Enter', isComposing: true })).toBe(true)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('disabled 时纯附件不能通过按钮或 Enter 提交', () => {
    const { onSubmit } = renderComposer({ value: '', hasAttachments: true, disabled: true })
    const send = screen.getByRole('button', { name: '发送' })
    expect(send).toBeDisabled()
    fireEvent.click(send)
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('busy 时点击停止只调用 onStop，Enter 仍可提交纯附件', () => {
    const onStop = vi.fn()
    const { onSubmit } = renderComposer({ value: '', hasAttachments: true, busy: true, onStop })
    fireEvent.click(screen.getByRole('button', { name: '停止' }))
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onSubmit.mock.calls).toEqual([['']])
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
    expect(button).toHaveClass('absolute', 'bottom-2', 'right-2', 'rounded-full', 'shadow-card', 'focus-visible:ring-focus')
    expect(textarea).toHaveClass('shadow-inset')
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

/**
 * 0.10.0 新增：attachments 插槽、onPaste / onDrop 透传、accessoryWidth 档位与越界。
 * 核心兼容性承诺：这些 prop 一个都不传时，DOM 结构 / 类名 / 行为与 0.9.0 逐字一致。
 */
describe('ChatComposer 0.10.0 附件插槽与粘贴/拖放', () => {
  it('不传 attachments：relative 容器子节点数与 0.9.0 一致（无 accessory 两个、有 accessory 三个）', () => {
    // 无 accessory：[textarea, 按钮]
    const { unmount } = renderComposer()
    const textarea = screen.getByRole('textbox')
    const relative = textarea.parentElement as HTMLElement
    expect(Array.from(relative.children)).toEqual([textarea, screen.getByRole('button', { name: '发送' })])
    expect(relative.querySelector('[data-slot="attachments"]')).toBeNull()
    unmount()

    // 有 accessory：[textarea, accessory 插槽, 按钮]
    renderComposer({ accessory: <span data-testid="accessory">72%</span> })
    const textareaWithAccessory = screen.getByRole('textbox')
    const relativeWithAccessory = textareaWithAccessory.parentElement as HTMLElement
    const slot = screen.getByTestId('accessory').parentElement as HTMLElement
    expect(Array.from(relativeWithAccessory.children)).toEqual([
      textareaWithAccessory,
      slot,
      screen.getByRole('button', { name: '发送' }),
    ])
    expect(relativeWithAccessory.querySelector('[data-slot="attachments"]')).toBeNull()
  })

  it('传 attachments：wrapper 是容器第一个子节点（data-slot="attachments"），textarea 的 min-h/max-h 不变', () => {
    const { unmount } = renderComposer()
    const baselineClasses = screen.getByRole('textbox').className
    unmount()

    renderComposer({ attachments: <span data-testid="attachment-chip">a.png</span> })
    const textarea = screen.getByRole('textbox')
    const relative = textarea.parentElement as HTMLElement

    const wrapper = relative.children[0] as HTMLElement
    expect(wrapper).toHaveAttribute('data-slot', 'attachments')
    expect(wrapper).toHaveClass('flex', 'flex-wrap', 'gap-1', 'px-3', 'pt-2')
    expect(wrapper).toContainElement(screen.getByTestId('attachment-chip'))
    // 位于 textarea 之前，且仍在 normal flow 里（absolute 定位的插槽/按钮不算）
    expect(relative.children[1]).toBe(textarea)
    expect(wrapper.compareDocumentPosition(textarea) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(wrapper).not.toHaveClass('absolute')
    // 高度数学不变：min-h / max-h 类与不传 attachments 时完全相同
    expect(textarea).toHaveClass('min-h-[90px]', 'max-h-[150px]', 'pb-10')
    expect(textarea.className).toBe(baselineClasses)
  })

  it('onPaste：paste 事件调用回调，回调内 preventDefault 后 textarea 值不变', () => {
    const onPaste = vi.fn((event: ClipboardEvent<HTMLTextAreaElement>) => event.preventDefault())
    const { onValueChange } = renderComposer({ onPaste })
    const textarea = screen.getByRole('textbox')

    const event = createEvent.paste(textarea)
    fireEvent(textarea, event)

    expect(onPaste).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
    expect((textarea as HTMLTextAreaElement).value).toBe('hello')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('onDrop：drop 事件调用回调，回调内 preventDefault 后 textarea 值不变', () => {
    const onDrop = vi.fn((event: DragEvent<HTMLTextAreaElement>) => event.preventDefault())
    const { onValueChange } = renderComposer({ onDrop })
    const textarea = screen.getByRole('textbox')

    const event = createEvent.drop(textarea)
    fireEvent(textarea, event)

    expect(onDrop).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
    expect((textarea as HTMLTextAreaElement).value).toBe('hello')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('textareaProps.onPaste 与 onPaste 同时存在时两者都调用，prop 先', () => {
    const calls: string[] = []
    const propPaste = vi.fn(() => calls.push('prop'))
    const textareaPropsPaste = vi.fn(() => calls.push('textareaProps'))
    renderComposer({ onPaste: propPaste, textareaProps: { onPaste: textareaPropsPaste } })

    fireEvent.paste(screen.getByRole('textbox'))

    expect(calls).toEqual(['prop', 'textareaProps'])
    expect(propPaste.mock.invocationCallOrder[0]).toBeLessThan(textareaPropsPaste.mock.invocationCallOrder[0])
  })

  it('accessoryWidth=32（默认）：textarea 含 pr-20（与 0.9.0 一致），无内联 paddingRight', () => {
    renderComposer({ accessory: <span data-testid="accessory">72%</span> })
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass('pr-20')
    expect(textarea).not.toHaveClass('pr-12', 'pr-28', 'pr-36')
    expect(textarea.style.paddingRight).toBe('')
  })

  it('accessoryWidth=64：类含 pr-28，不含 pr-20', () => {
    renderComposer({ accessory: <span data-testid="accessory">64</span>, accessoryWidth: 64 })
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass('pr-28')
    expect(textarea).not.toHaveClass('pr-20', 'pr-12', 'pr-36')
    expect(textarea.style.paddingRight).toBe('')
  })

  it('accessoryWidth=96：类含 pr-36', () => {
    renderComposer({ accessory: <span data-testid="accessory">96</span>, accessoryWidth: 96 })
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass('pr-36')
    expect(textarea).not.toHaveClass('pr-20', 'pr-28', 'pr-12')
    expect(textarea.style.paddingRight).toBe('')
  })

  it('accessoryWidth=50（越界档位）：无 pr-20/pr-28/pr-36，内联 paddingRight=98px', () => {
    renderComposer({ accessory: <span data-testid="accessory">50</span>, accessoryWidth: 50 })
    const textarea = screen.getByRole('textbox')
    expect(textarea).not.toHaveClass('pr-20', 'pr-28', 'pr-36')
    // 48（插槽 right-12）+ 50 = 98
    expect(textarea.style.paddingRight).toBe('98px')
  })

  it('accessory 为 falsy 时 accessoryWidth 被忽略：仍 pr-12，无内联 paddingRight', () => {
    renderComposer({ accessoryWidth: 64 })
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass('pr-12')
    expect(textarea).not.toHaveClass('pr-20', 'pr-28', 'pr-36')
    expect(textarea.style.paddingRight).toBe('')
  })

  it('不传 onPaste / onDrop：行为与 0.9.0 一致（paste / drop 不被 kit 阻止，值不变，textareaProps 同名属性只调一次）', () => {
    const { onValueChange, unmount } = renderComposer()
    const textarea = screen.getByRole('textbox')

    const pasteEvent = createEvent.paste(textarea)
    fireEvent(textarea, pasteEvent)
    expect(pasteEvent.defaultPrevented).toBe(false)

    const dropEvent = createEvent.drop(textarea)
    fireEvent(textarea, dropEvent)
    expect(dropEvent.defaultPrevented).toBe(false)

    // kit 既不挂监听也不经手值：原生默认行为不受影响
    expect((textarea as HTMLTextAreaElement).value).toBe('hello')
    expect(onValueChange).not.toHaveBeenCalled()
    unmount()

    // 只走旧写法（textareaProps.onPaste）时保持原样：调用一次，不被包成两次
    const legacyPaste = vi.fn()
    renderComposer({ textareaProps: { onPaste: legacyPaste } })
    fireEvent.paste(screen.getByRole('textbox'))
    expect(legacyPaste).toHaveBeenCalledTimes(1)
  })
})
