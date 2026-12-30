import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { JsonView } from './JsonView'

describe('JsonView 只读 JSON 块', () => {
  it('对象格式化为两空格缩进 JSON', () => {
    render(<JsonView value={{ a: 1, nested: { b: 'x' } }} />)
    const pre = screen.getByText(/"a": 1/).closest('pre')!
    expect(pre.textContent).toContain('"nested": {')
    expect(pre).toHaveClass('font-mono', 'text-xs', 'overflow-auto', 'shadow-inset')
  })

  it('字符串/数字/null 均可序列化', () => {
    const { rerender } = render(<JsonView value="hello" />)
    expect(screen.getByText('"hello"')).toBeInTheDocument()
    rerender(<JsonView value={null} />)
    expect(screen.getByText('null')).toBeInTheDocument()
  })

  it('循环引用序列化失败时降级 String(value) 不抛错', () => {
    const circular: Record<string, unknown> = {}
    circular.self = circular
    render(<JsonView value={circular} />)
    expect(screen.getByText('[object Object]')).toBeInTheDocument()
  })

  it('渲染 label 与 tag', () => {
    render(<JsonView label="输入" tag="read_file" value={{ path: '/tmp' }} />)
    expect(screen.getByText('输入')).toHaveClass('text-xs', 'font-medium', 'text-fg-muted')
    expect(screen.getByText('read_file')).toBeInTheDocument()
  })

  it('maxHeight 作用于 pre，className 追加不丢基础类', () => {
    const { container } = render(<JsonView value={{}} maxHeight="6rem" className="mt-2" />)
    const pre = container.querySelector('pre')!
    expect(pre).toHaveStyle({ maxHeight: '6rem' })
    expect(container.firstElementChild).toHaveClass('mt-2', 'min-w-0')
  })
})
