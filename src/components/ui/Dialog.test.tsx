import { ComponentProps } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { AppDialog } from './Dialog'

function renderDialog(props: Partial<ComponentProps<typeof AppDialog>> = {}) {
  const onOpenChange = vi.fn()
  const utils = render(
    <AppDialog open onOpenChange={onOpenChange} title="新增任务" {...props}>
      <p>表单内容</p>
    </AppDialog>,
  )
  return { onOpenChange, ...utils }
}

describe('AppDialog 开关渲染', () => {
  it('open 时渲染 title / children / footer', () => {
    renderDialog({ footer: <button type="button">确定</button> })
    expect(screen.getByText('新增任务')).toBeInTheDocument()
    expect(screen.getByText('表单内容')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '确定' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '关闭' })).toBeInTheDocument()
  })

  it('open=false 时不渲染任何内容', () => {
    renderDialog({ open: false })
    expect(screen.queryByText('新增任务')).not.toBeInTheDocument()
    expect(screen.queryByText('表单内容')).not.toBeInTheDocument()
  })

  it('面板使用 shadow-float 浮层投影并保留移动端 sheet 类', () => {
    renderDialog()
    const panel = screen.getByRole('dialog')
    expect(panel).toHaveClass('shadow-float', 'max-md:rounded-t-xl')
    expect(panel).not.toHaveClass('shadow-xl')
  })

  it('footer 缺省时不渲染底部按钮区', () => {
    renderDialog()
    expect(screen.queryByRole('button', { name: '确定' })).not.toBeInTheDocument()
  })
})

describe('AppDialog 关闭交互', () => {
  it('按 Esc 触发 onOpenChange(false)', () => {
    const { onOpenChange } = renderDialog()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('点击右上关闭按钮触发 onOpenChange(false)', () => {
    const { onOpenChange } = renderDialog()
    fireEvent.click(screen.getByRole('button', { name: '关闭' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

describe('AppDialog 宽度档', () => {
  it('默认 md：max-w-md', () => {
    renderDialog()
    expect(screen.getByRole('dialog')).toHaveClass('max-w-md')
  })

  it('sm/md/lg 档：w 为 calc(100%-2rem) 且各自封顶，不残留其他档的 max-w', () => {
    renderDialog({ width: 'lg' })
    const panel = screen.getByRole('dialog')
    expect(panel).toHaveClass('w-[calc(100%-2rem)]')
    expect(panel).not.toHaveClass('w-[80vw]')
    expect(panel).toHaveClass('max-w-lg')
    expect(panel).not.toHaveClass('max-w-md')
  })

  it('xl 档：w-[80vw] 封顶 1440px，不残留 calc 宽与 md/lg 封顶类', () => {
    renderDialog({ width: 'xl' })
    const panel = screen.getByRole('dialog')
    expect(panel).toHaveClass('w-[80vw]')
    expect(panel).toHaveClass('max-w-[1440px]')
    // 基类不再带 w：否则同前缀类与 w-[80vw] 的胜者由样式表顺序决定（实测 calc 会赢）
    expect(panel).not.toHaveClass('w-[calc(100%-2rem)]')
    expect(panel).not.toHaveClass('max-w-md')
    expect(panel).not.toHaveClass('max-w-lg')
  })
})
