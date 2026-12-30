import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { InlineCitation } from './InlineCitation'
import type { SourceItem } from './Sources'

const SAMPLE: SourceItem[] = [
  {
    title: '设计系统规范',
    url: 'https://www.example.com/docs/design',
    snippet: '语义令牌与明暗主题约定',
    author: '设计组',
    publishedAt: '2026-12-01',
  },
  {
    title: '内部知识库',
    url: '/docs/internal/42',
    domain: 'wiki.internal',
  },
]

describe('InlineCitation 触发器文案与空态', () => {
  it('空数组与运行时全无效项返回 null', () => {
    const { container, rerender } = render(<InlineCitation sources={[]} />)
    expect(container.firstChild).toBeNull()

    rerender(<InlineCitation sources={[null as unknown as SourceItem]} />)
    expect(container.firstChild).toBeNull()
  })

  it('文案优先级：label（非空白） > index（0 基 → [index+1]） > 域名/标题', () => {
    const { rerender } = render(<InlineCitation sources={SAMPLE} label="资料" index={0} />)
    expect(screen.getByRole('button', { name: '资料 +1' })).toBeInTheDocument()

    rerender(<InlineCitation sources={SAMPLE} label="   " index={2} />)
    expect(screen.getByRole('button', { name: '[3] +1' })).toBeInTheDocument()

    rerender(<InlineCitation sources={SAMPLE} index={1.7} />)
    expect(screen.getByRole('button', { name: '[2] +1' })).toBeInTheDocument()

    rerender(<InlineCitation sources={SAMPLE} index={-1} />)
    // 非法 index 回落首来源域名（去 www.）
    expect(screen.getByRole('button', { name: 'example.com +1' })).toBeInTheDocument()

    rerender(<InlineCitation sources={SAMPLE} />)
    expect(screen.getByRole('button', { name: 'example.com +1' })).toBeInTheDocument()
  })

  it('无域名时回落 domain 字段或 title，再兜底 labels.untitled', () => {
    const { rerender } = render(
      <InlineCitation sources={[{ title: '纯文本条目', url: 'mailto:a@b.com' }]} />,
    )
    expect(screen.getByRole('button', { name: '纯文本条目' })).toBeInTheDocument()

    rerender(<InlineCitation sources={[{ title: '纯文本条目', url: 'mailto:a@b.com', domain: 'kb' }]} />)
    expect(screen.getByRole('button', { name: 'kb' })).toBeInTheDocument()

    rerender(
      <InlineCitation
        sources={[{ title: '  ', url: 'javascript:alert(1)' }]}
        labels={{ untitled: '无来源标题' }}
      />,
    )
    expect(screen.getByRole('button', { name: '无来源标题' })).toBeInTheDocument()
  })

  it('多来源追加 +{N-1} 后缀，追加 className 不丢基础布局类', () => {
    const three = [...SAMPLE, { title: '第三条', url: 'https://third.example.com' }]
    const { container } = render(
      <InlineCitation sources={three} index={0} className="ml-2" />,
    )
    const trigger = screen.getByRole('button', { name: '[1] +2' })
    expect(trigger).toHaveClass('ml-2', 'bg-accent-soft', 'text-accent', 'max-w-40', 'rounded-full')
    expect(trigger).toHaveAttribute('type', 'button')
    expect(trigger.querySelector('.truncate')).not.toBeNull()
    // 不产生嵌套 button
    expect(container.querySelectorAll('button')).toHaveLength(1)
  })
})

describe('InlineCitation 浮层内容与 URL 安全', () => {
  it('单来源与多来源默认标题，labels 逐键浅合并不丢默认 title 函数', () => {
    const { rerender } = render(<InlineCitation sources={[SAMPLE[0]]} defaultOpen />)
    expect(screen.getByRole('dialog', { name: '引用来源' })).toBeInTheDocument()

    rerender(<InlineCitation sources={SAMPLE} defaultOpen labels={{ untitled: '未知条目' }} />)
    // 只传 untitled 时默认 title(count) 函数仍在
    expect(screen.getByRole('dialog', { name: '引用来源（2）' })).toBeInTheDocument()

    rerender(<InlineCitation sources={SAMPLE} defaultOpen labels={{ title: (n) => `${n} 个出处` }} />)
    expect(screen.getByRole('dialog', { name: '2 个出处' })).toBeInTheDocument()
  })

  it('链接白名单与外链属性：http(s)///host 新窗安全属性，相对路径与 mailto 当前导航，javascript: 降级纯文本', () => {
    const mixed: SourceItem[] = [
      { title: 'HTTPS 外链', url: 'https://www.example.com/a' },
      { title: '协议相对外链', url: '//cdn.example.com/b' },
      { title: '站内文档', url: '/docs/guide' },
      { title: '邮件反馈', url: 'mailto:team@example.com' },
      { title: '恶意脚本链接', url: 'javascript:alert(1)', snippet: '不应渲染为链接' },
      { title: '无 URL 条目' },
    ]
    render(<InlineCitation sources={mixed} defaultOpen />)

    const httpsLink = screen.getByText('HTTPS 外链').closest('a')
    expect(httpsLink).toHaveAttribute('href', 'https://www.example.com/a')
    expect(httpsLink).toHaveAttribute('target', '_blank')
    expect(httpsLink).toHaveAttribute('rel', 'noopener noreferrer')

    const protoRelative = screen.getByText('协议相对外链').closest('a')
    expect(protoRelative).toHaveAttribute('href', '//cdn.example.com/b')
    expect(protoRelative).toHaveAttribute('target', '_blank')
    expect(protoRelative).toHaveAttribute('rel', 'noopener noreferrer')

    const internalLink = screen.getByText('站内文档').closest('a')
    expect(internalLink).toHaveAttribute('href', '/docs/guide')
    expect(internalLink).not.toHaveAttribute('target')
    expect(internalLink).not.toHaveAttribute('rel')

    const mailLink = screen.getByText('邮件反馈').closest('a')
    expect(mailLink).toHaveAttribute('href', 'mailto:team@example.com')
    expect(mailLink).not.toHaveAttribute('target')

    expect(screen.getByText('恶意脚本链接').closest('a')).toBeNull()
    expect(screen.getByText('不应渲染为链接').closest('a')).toBeNull()
    expect(screen.getByText('无 URL 条目').closest('a')).toBeNull()

    const dialog = screen.getByRole('dialog')
    // 6 条里 4 条合法链接，无嵌套链接、无嵌套按钮
    expect(dialog.querySelectorAll('a')).toHaveLength(4)
    expect(dialog.querySelector('a a')).toBeNull()
    expect(dialog.querySelector('button')).toBeNull()
  })

  it('标题兜底链 title → domain → untitled，域名展示去 www.，长文本/窄屏类齐全', () => {
    const items: SourceItem[] = [
      { title: '  ', url: 'https://www.example.org/path', snippet: `https://very-long.example.org/${'x'.repeat(200)}` },
      { title: '', url: 'javascript:alert(1)' },
    ]
    render(<InlineCitation sources={items} defaultOpen labels={{ untitled: '未收录来源' }} />)
    const dialog = screen.getByRole('dialog')
    // 第 1 条 title 为空 → 标题与域名两处都显示 example.org（自动去 www.）
    expect(screen.getAllByText('example.org')).toHaveLength(2)
    expect(screen.getByText('未收录来源')).toBeInTheDocument()

    const snippet = dialog.querySelector('.line-clamp-2')
    expect(snippet).not.toBeNull()
    expect(snippet).toHaveClass('line-clamp-2', 'min-w-0')
    expect(snippet?.textContent).toContain('https://very-long.example.org/')
    expect(dialog).toHaveClass('w-72', 'max-w-[calc(100vw-2rem)]', 'bg-surface', 'border-border', 'shadow-float')
    expect(dialog).not.toHaveClass('shadow-lg')
  })
})

describe('InlineCitation 受控、非受控与键盘交互', () => {
  it('非受控点击打开/关闭并触发 onOpenChange', () => {
    const onOpenChange = vi.fn()
    render(<InlineCitation sources={SAMPLE} onOpenChange={onOpenChange} />)
    const trigger = screen.getByRole('button', { name: 'example.com +1' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(onOpenChange).toHaveBeenLastCalledWith(true)

    fireEvent.click(trigger)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('受控 open=false：内部交互只回调 onOpenChange 不自行展开；回写 open 后展开', () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <InlineCitation sources={SAMPLE} open={false} onOpenChange={onOpenChange} />,
    )
    const trigger = screen.getByRole('button', { name: 'example.com +1' })
    fireEvent.click(trigger)
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(<InlineCitation sources={SAMPLE} open={true} onOpenChange={onOpenChange} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('非受控 Esc 关闭并归还焦点到触发器', async () => {
    render(<InlineCitation sources={SAMPLE} />)
    const trigger = screen.getByRole('button', { name: 'example.com +1' })
    fireEvent.click(trigger)
    const dialog = screen.getByRole('dialog')
    // 焦点进入浮层链接后按 Esc
    const link = screen.getByText('设计系统规范').closest('a')!
    link.focus()
    expect(link).toHaveFocus()

    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('非受控点击外部区域关闭浮层', async () => {
    render(
      <div>
        <button type="button">外部按钮</button>
        <InlineCitation sources={SAMPLE} />
      </div>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'example.com +1' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    // Radix DismissableLayer 在 setTimeout(0) 后才挂载外部 pointerdown 监听
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    const outside = screen.getByRole('button', { name: '外部按钮' })
    fireEvent.pointerDown(outside, { button: 0, ctrlKey: false })
    fireEvent.click(outside)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
