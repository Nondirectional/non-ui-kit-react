import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Sources, type SourceItem } from './Sources'

const SAMPLE: SourceItem[] = [
  {
    title: '组件库设计规范',
    url: 'https://www.example.com/docs/spec',
    snippet: '关于语义 token 与受控组件的约定。',
    author: '设计系统组',
    publishedAt: '2026-12-01',
  },
  {
    title: '内部知识库条目',
    url: '/docs/knowledge/42',
    domain: 'wiki.internal',
  },
]

function toggle(container: HTMLElement) {
  const details = container.querySelector('details')!
  details.open = !details.open
  fireEvent(details, new Event('toggle', { bubbles: true }))
}

describe('Sources 展开与文案', () => {
  it('空列表返回 null', () => {
    const { container } = render(<Sources sources={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('默认收起，折叠标题显示来源数量', () => {
    const { container } = render(<Sources sources={SAMPLE} />)
    expect(container.querySelector('details')).not.toHaveAttribute('open')
    expect(screen.getByText('参考来源（2）')).toBeInTheDocument()
  })

  it('defaultOpen 非受控初始展开，toggle 时回调', () => {
    const onOpenChange = vi.fn()
    const { container } = render(<Sources sources={SAMPLE} defaultOpen onOpenChange={onOpenChange} />)
    expect(container.querySelector('details')).toHaveAttribute('open')
    toggle(container)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('受控 open：toggle 只回调 onOpenChange，由调用方回写', () => {
    const onOpenChange = vi.fn()
    const { container } = render(<Sources sources={SAMPLE} open={false} onOpenChange={onOpenChange} />)
    toggle(container)
    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it('labels.trigger 覆盖默认文案', () => {
    render(<Sources sources={SAMPLE} labels={{ trigger: (n) => `${n} citations` }} />)
    expect(screen.getByText('2 citations')).toBeInTheDocument()
  })

  it('追加 className 不丢基础类', () => {
    const { container } = render(<Sources sources={SAMPLE} className="mt-2" />)
    expect(container.querySelector('details')).toHaveClass('mt-2', 'min-w-0', 'group')
  })
})

describe('Sources 链接安全与字段展示', () => {
  it('合法 http(s) 链接渲染安全属性并自动提取去 www. 的域名', () => {
    const { container } = render(<Sources sources={[SAMPLE[0]]} defaultOpen />)
    const link = screen.getByRole('link', { name: /组件库设计规范/ })
    expect(link).toHaveAttribute('href', 'https://www.example.com/docs/spec')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveTextContent('example.com')
    expect(link).toHaveTextContent('设计系统组')
    expect(link).toHaveTextContent('2026-12-01')
    expect(link).toHaveTextContent('关于语义 token 与受控组件的约定。')
    expect(container.querySelector('.line-clamp-2')).toBeInTheDocument()
  })

  it('站内相对路径渲染 <a> 且不强制新窗口，优先使用显式 domain', () => {
    render(<Sources sources={[SAMPLE[1]]} defaultOpen />)
    const link = screen.getByRole('link', { name: /内部知识库条目/ })
    expect(link).toHaveAttribute('href', '/docs/knowledge/42')
    expect(link).not.toHaveAttribute('target')
    expect(link).toHaveTextContent('wiki.internal')
  })

  it('javascript: / data: 等非法 URL 降级为纯文本，不渲染 <a>', () => {
    const { container } = render(
      <Sources
        defaultOpen
        sources={[
          { title: '恶意脚本', url: 'javascript:alert(1)' },
          { title: '大小写绕过', url: 'JaVaScRiPt:alert(1)' },
          { title: '数据协议', url: 'data:text/html,<script>alert(1)</script>' },
          { title: '纯文本条目' },
        ]}
      />,
    )
    expect(container.querySelectorAll('a')).toHaveLength(0)
    for (const title of ['恶意脚本', '大小写绕过', '数据协议', '纯文本条目']) {
      expect(screen.getByText(title)).toBeInTheDocument()
    }
  })

  it('窄屏布局类存在，长标题与域名可截断', () => {
    const { container } = render(
      <Sources
        defaultOpen
        sources={[{ title: 'A'.repeat(120), url: 'https://example.com/' + 'b'.repeat(120) }]}
      />,
    )
    expect(container.querySelector('li')).toHaveClass('min-w-0', 'shadow-card')
    expect(container.querySelector('a')).toHaveClass('min-w-0')
    expect(container.querySelector('.truncate')).toBeInTheDocument()
  })

  it('渲染层兜底过滤畸形条目', () => {
    const malformed = [null, undefined, { title: '正常条目' }] as unknown as SourceItem[]
    render(<Sources sources={malformed} defaultOpen />)
    expect(screen.getByText('正常条目')).toBeInTheDocument()
    expect(screen.getByText('参考来源（1）')).toBeInTheDocument()
  })
})
