import { fireEvent, render, screen } from '@testing-library/react'
import rehypeHighlight from 'rehype-highlight'
import { describe, expect, it, vi } from 'vitest'
import { Markdown } from './Markdown'

/*
 * memo 用例需要观测「同 props 是否重解析」：把 rehype-highlight 包一层计数 mock，
 * 仍调用真实实现，GFM / 高亮断言不受影响。
 */
vi.mock('rehype-highlight', async (importOriginal) => {
  const actual = await importOriginal<typeof import('rehype-highlight')>()
  return { default: vi.fn(actual.default) }
})

describe('Markdown', () => {
  it('渲染 GFM 表格', () => {
    const { container } = render(<Markdown content={'| 名称 | 值 |\n| - | - |\n| a | 1 |'} />)
    const table = container.querySelector('table')
    expect(table).toBeInTheDocument()
    expect(table?.querySelectorAll('th')).toHaveLength(2)
    expect(table?.querySelectorAll('td')).toHaveLength(2)
  })

  it('渲染 GFM 任务列表（checkbox 为 disabled）', () => {
    const { container } = render(<Markdown content={'- [x] 已完成\n- [ ] 待办'} />)
    const checkboxes = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(2)
    expect(checkboxes[0]).toBeChecked()
    expect(checkboxes[0]).toBeDisabled()
    expect(checkboxes[1]).not.toBeChecked()
  })

  it('代码块高亮并带 hljs 类名', () => {
    const { container } = render(<Markdown content={'```js\nconst answer = 42\n```'} />)
    const code = container.querySelector('pre code')
    expect(code).toHaveClass('hljs', 'language-js')
    expect(code?.querySelector('.hljs-keyword')).toBeInTheDocument()
  })

  it('无语言标注的代码块不高亮（rehype-highlight 默认 detect=false，与 zhiyu 一致）', () => {
    const { container } = render(<Markdown content={'```\nconst answer = 42\n```'} />)
    expect(container.querySelector('pre code')).not.toHaveClass('hljs')
  })

  it('streaming=true 时在末尾渲染 aria-hidden 光标', () => {
    const { container } = render(<Markdown content="你好" streaming />)
    const cursor = container.querySelector('.streaming-cursor')
    expect(cursor).toHaveAttribute('aria-hidden', 'true')
    expect(container.firstElementChild?.lastElementChild).toBe(cursor)
  })

  it('streaming 缺省时不渲染光标', () => {
    const { container } = render(<Markdown content="你好" />)
    expect(container.querySelector('.streaming-cursor')).not.toBeInTheDocument()
  })

  it('className 只追加布局类', () => {
    const { container } = render(<Markdown content="正文" className="max-w-none" />)
    expect(container.firstChild).toHaveClass('markdown-body', 'max-w-none')
  })

  it('memo：同 props 重渲染不重解析', () => {
    const plugin = vi.mocked(rehypeHighlight)
    plugin.mockClear()
    const { rerender } = render(<Markdown content="hello" />)
    expect(plugin).toHaveBeenCalledTimes(1)

    rerender(<Markdown content="hello" />)
    expect(plugin).toHaveBeenCalledTimes(1)

    rerender(<Markdown content="changed" />)
    expect(plugin).toHaveBeenCalledTimes(2)
  })
})

describe('Markdown citations 行内引用锚点', () => {
  const sources = [
    { title: '第一篇来源', url: 'https://example.com/a' },
    { title: '第二篇来源', url: 'https://example.com/b' },
  ]

  it('不传 citations 或传空数组时 [n] 保持纯文本，不渲染触发按钮', () => {
    const { container, rerender } = render(<Markdown content="结论[1]与[2]" />)
    expect(container.textContent).toContain('结论[1]与[2]')
    expect(container.querySelector('button')).toBeNull()

    rerender(<Markdown content="结论[1]与[2]" citations={[]} />)
    expect(container.textContent).toContain('结论[1]与[2]')
    expect(container.querySelector('button')).toBeNull()
  })

  it('传入 citations 后 [1] [2] 渲染为 InlineCitation，点击弹出对应来源', () => {
    const { container } = render(<Markdown content="先看[1]再看[2]，重复引用[1]。" citations={sources} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(3)
    expect(buttons[0]).toHaveTextContent('[1]')
    expect(buttons[1]).toHaveTextContent('[2]')
    expect(buttons[2]).toHaveTextContent('[1]')
    // 不遗留 sup 包裹 button，正文文本与按钮文本拼接后与原文逐字一致
    expect(container.querySelector('p')).toHaveTextContent('先看[1]再看[2]，重复引用[1]。')
    expect(container.querySelector('sup')).toBeNull()

    fireEvent.click(buttons[1])
    expect(screen.getByText('第二篇来源')).toBeInTheDocument()
    expect(screen.queryByText('第一篇来源')).not.toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText('第二篇来源')).not.toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button')[0])
    expect(screen.getByText('第一篇来源')).toBeInTheDocument()
  })

  it('代码块、行内代码、链接文本与非法序号内的 [1] 不替换为按钮', () => {
    const { container } = render(
      <Markdown
        content={[
          '正文[1]、[0]、[01]、[9]、`code [1]`、半截[1',
          '',
          '```js',
          'const a = "[1]"',
          '```',
          '',
          '[查看 [1]](https://example.com)',
        ].join('\n')}
        citations={sources}
      />,
    )

    // 只有正文开头的 [1] 变成按钮
    expect(screen.getAllByRole('button')).toHaveLength(1)

    const inlineCode = Array.from(container.querySelectorAll('code')).find((node) =>
      node.textContent?.includes('code [1]'),
    )
    expect(inlineCode?.textContent).toContain('code [1]')

    const pre = container.querySelector('pre')
    expect(pre?.textContent).toContain('const a = "[1]"')
    expect(pre?.querySelector('button')).toBeNull()

    const link = container.querySelector('a[href="https://example.com"]')
    expect(link).not.toBeNull()
    expect(link?.textContent).toContain('[1]')
    expect(link?.querySelector('button')).toBeNull()

    expect(container.textContent).toContain('[0]')
    expect(container.textContent).toContain('[01]')
    expect(container.textContent).toContain('[9]')
    expect(container.textContent).toContain('、半截[1')
  })

  it('流式半截 [1 到达右括号后升级为 InlineCitation', () => {
    const { container, rerender } = render(<Markdown content="结论[1" citations={sources} />)
    expect(container.querySelector('button')).toBeNull()
    expect(container.textContent).toContain('结论[1')

    rerender(<Markdown content="结论[1]" citations={sources} />)
    expect(screen.getByRole('button', { name: '[1]' })).toBeInTheDocument()
  })

  it('代码高亮与 citations 同时开启时互不干扰', () => {
    const { container } = render(
      <Markdown content={'```js\nconst answer = 42\n```\n\n引用[2]'} citations={sources} />,
    )
    expect(container.querySelector('pre code')).toHaveClass('hljs', 'language-js')
    expect(screen.getByRole('button', { name: '[2]' })).toBeInTheDocument()
  })
})
