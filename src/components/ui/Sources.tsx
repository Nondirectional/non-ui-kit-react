import { Disclosure } from './Disclosure'
import { IconBook } from '../../icons'
import { cn } from '../../cn'
import { safeHref } from '../../utils/url'

export interface SourceItem {
  /** 来源标题 */
  title: string
  /** 来源链接；仅 http: / https: / mailto: 与站内相对路径会被渲染为 <a> */
  url?: string
  /** 展示域名；未传时从合法 http(s) 链接自动提取并去掉 www. */
  domain?: string
  /** 摘要片段（最多两行截断） */
  snippet?: string
  /** 作者 */
  author?: string
  /** 发布日期等时间文案 */
  publishedAt?: string
}

export interface SourcesLabels {
  /** 折叠标题文案，参数为来源数量 */
  trigger: (count: number) => string
}

export interface SourcesProps {
  /** 引用来源列表；空列表返回 null */
  sources: readonly SourceItem[]
  /** 受控展开态（传了即受控） */
  open?: boolean
  /** 非受控初始展开态，默认 false */
  defaultOpen?: boolean
  /** 展开态变化回调 */
  onOpenChange?: (open: boolean) => void
  /** 覆盖默认文案（默认简体中文） */
  labels?: Partial<SourcesLabels>
  /** 只追加布局类 */
  className?: string
}

const DEFAULT_LABELS: SourcesLabels = {
  trigger: (count) => `参考来源（${count}）`,
}

/** 仅从合法 http(s) 链接提取域名，去掉 www. 前缀 */
function domainFromHref(href: string | undefined): string | undefined {
  if (!href) return undefined
  try {
    const parsed = new URL(href)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined
    return parsed.hostname.replace(/^www\./, '') || undefined
  } catch {
    return undefined
  }
}

/** 外链（http/https 与 //host）才在新窗口打开，站内相对路径与 mailto 保持当前导航 */
function isExternalHttp(href: string): boolean {
  return /^(?:https?:)?\/\//i.test(href)
}

/**
 * 引用来源列表：基于 Disclosure 的可折叠来源清单，用于 RAG / 搜索类回答。
 * 所有链接经 `safeHref` 白名单过滤，非法 URL 降级为纯文本（不渲染 <a>），
 * 避免模型生成的 javascript: / data: 链接被执行。颜色全走语义 token。
 */
export function Sources({
  sources,
  open,
  defaultOpen = false,
  onOpenChange,
  labels,
  className,
}: SourcesProps) {
  const items = sources.filter((item): item is SourceItem => item != null && typeof item === 'object')
  if (items.length === 0) return null

  const trigger = { ...DEFAULT_LABELS, ...labels }.trigger(items.length)

  return (
    <Disclosure
      variant="plain"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      className={cn('min-w-0', className)}
      summary={
        <span className="flex min-w-0 items-center gap-1.5 text-fg-muted">
          <IconBook size={14} className="shrink-0 text-fg-subtle" />
          <span className="truncate">{trigger}</span>
        </span>
      }
    >
      <ol className="m-0 list-none space-y-1.5 p-0">
        {items.map((item, index) => {
          const href = safeHref(item.url)
          const domain = item.domain?.trim() || domainFromHref(href)
          const title = item.title?.trim() || domain || '未命名来源'
          const content = (
            <>
              <span className="min-w-0 truncate text-xs font-medium text-fg">{title}</span>
              {(domain || item.author || item.publishedAt) && (
                <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-fg-subtle">
                  {domain && <span className="truncate">{domain}</span>}
                  {item.author && <span className="shrink-0">{item.author}</span>}
                  {item.publishedAt && <span className="shrink-0">{item.publishedAt}</span>}
                </span>
              )}
              {item.snippet && (
                <span className="line-clamp-2 text-xs leading-relaxed text-fg-muted">
                  {item.snippet}
                </span>
              )}
            </>
          )
          const linkClasses =
            'flex min-w-0 flex-col gap-0.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus hover:underline'

          return (
            <li key={index} className="min-w-0 rounded-md border border-border bg-surface px-2.5 py-2">
              {href ? (
                <a
                  href={href}
                  className={linkClasses}
                  {...(isExternalHttp(href)
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {content}
                </a>
              ) : (
                <div className="flex min-w-0 flex-col gap-0.5">{content}</div>
              )}
            </li>
          )
        })}
      </ol>
    </Disclosure>
  )
}
