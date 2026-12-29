import { memo } from 'react'
import type { ComponentProps } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { cn } from '../../cn'
import { rehypeInlineCitations } from '../../utils/markdownCitations'
import { InlineCitation } from './InlineCitation'
import type { SourceItem } from './Sources'

type RehypePlugins = NonNullable<ComponentProps<typeof ReactMarkdown>['rehypePlugins']>
type MarkdownComponents = NonNullable<ComponentProps<typeof ReactMarkdown>['components']>

export interface MarkdownProps {
  /** Markdown 源文本（GFM 子集：表格 / 任务列表 / 删除线 / 自动链接） */
  content: string
  /** true 时在末尾渲染闪烁光标（流式进行中），aria-hidden */
  streaming?: boolean
  /** 只追加布局类 */
  className?: string
  /**
   * 可选引用来源表：传入非空数组后，正文里的 [n]（1 基）渲染为 citations[n - 1] 的
   * InlineCitation；代码块、行内代码、链接文本内及无效序号（0 / 前导零 / 越界）保持原文。
   * 不传或空数组时渲染行为与不传完全一致。
   */
  citations?: readonly SourceItem[]
}

/**
 * Markdown 渲染件：GFM + 代码高亮（rehype-highlight 默认 detect=false，代码块需标注语言）。
 * 排版样式不随 JS 走，消费方需自行 `@import '@non/ui/markdown.css'`；
 * highlight.js 主题 CSS（如 github-dark）同样由消费方自引。
 * 传 citations 时自动把正文 [n] 锚点替换为行内引用气泡（安全复用 safeHref）。
 *
 * memo 包裹：流式期间只有正在流的那条消息重解析，历史消息同 props 跳过渲染。
 * 不提供 forwardRef——react-markdown 根节点不可控，无稳定 DOM 句柄可暴露。
 */
export const Markdown = memo(function Markdown({
  content,
  streaming = false,
  className,
  citations,
}: MarkdownProps) {
  const citationSources = citations ?? []
  const hasCitations = citationSources.length > 0
  const rehypePlugins: RehypePlugins = hasCitations
    ? [rehypeHighlight, rehypeInlineCitations(citationSources.length)]
    : [rehypeHighlight]

  const components: MarkdownComponents | undefined = hasCitations
    ? {
        sup: ({ node: _node, children, ...rest }) => {
          const rawIndex = (rest as Record<string, unknown>)['data-citation-index']
          const digits = typeof rawIndex === 'string' ? rawIndex : ''
          const idx = digits !== '' && /^\d+$/.test(digits) ? Number(digits) : NaN
          const source =
            Number.isSafeInteger(idx) && idx >= 0 && idx < citationSources.length
              ? citationSources[idx]
              : undefined
          if (source != null && typeof source === 'object') {
            return <InlineCitation sources={[source]} index={idx} />
          }
          return <sup {...rest}>{children}</sup>
        },
      }
    : undefined

  return (
    <div className={cn('markdown-body', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {content}
      </ReactMarkdown>
      {streaming ? <span className="streaming-cursor" aria-hidden /> : null}
    </div>
  )
})
