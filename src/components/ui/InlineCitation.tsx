import * as Popover from '@radix-ui/react-popover'
import { cn } from '../../cn'
import { safeHref } from '../../utils/url'
import { domainFromHref, isExternalHttp } from './sourceMeta'
import type { SourceItem } from './Sources'

export interface InlineCitationLabels {
  /** 浮层标题文案，参数为有效来源数量（默认 (n) => n > 1 ? `引用来源（${n}）` : '引用来源'） */
  title: (count: number) => string
  /** 来源缺少 title 与 domain 时的兜底标题（默认 '未命名来源'，与 Sources 一致） */
  untitled: string
}

export interface InlineCitationProps {
  /** 引用来源列表（复用 Sources 的 SourceItem）；空数组或全无效项返回 null */
  sources: readonly SourceItem[]
  /** 0 基引用序号：传入时默认触发器文案为 [index + 1]；未传时取首来源域名或标题 */
  index?: number
  /** 自定义触发器文本（非空白字符串时优先级最高） */
  label?: string
  /** 受控展开态（open !== undefined 即受控，需配合 onOpenChange 回写） */
  open?: boolean
  /** 非受控初始展开态，默认 false */
  defaultOpen?: boolean
  /** 浮层展开态变化回调 */
  onOpenChange?: (open: boolean) => void
  /** 覆盖默认文案（逐键浅合并，不丢未传键的默认函数/文案） */
  labels?: Partial<InlineCitationLabels>
  /** 只追加触发器按钮的布局类 */
  className?: string
}

const DEFAULT_LABELS: InlineCitationLabels = {
  title: (count) => (count > 1 ? `引用来源（${count}）` : '引用来源'),
  untitled: '未命名来源',
}

const TRIGGER_CLASSES =
  'inline-flex max-w-40 min-w-0 items-center gap-1 rounded-full bg-accent-soft px-1.5 py-0.5 align-baseline text-[11px] leading-none font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'

const ITEM_BOX_CLASSES =
  'flex min-w-0 flex-col gap-0.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'

/**
 * 行内引用气泡：点击/键盘打开非模态 Popover，展示 1~N 个引用来源。
 * 文案优先级 label > [index + 1] > 首来源域名/标题，多来源追加 +N 后缀；
 * 链接全部经 safeHref 白名单过滤，非法 URL 降级纯文本（不渲染 <a>）。
 * 复用 SourceItem，不引入额外类型与运行时依赖。
 */
export function InlineCitation({
  sources,
  index,
  label,
  open,
  defaultOpen = false,
  onOpenChange,
  labels,
  className,
}: InlineCitationProps) {
  const items = sources.filter((item): item is SourceItem => item != null && typeof item === 'object')
  if (items.length === 0) return null

  const mergedLabels = { ...DEFAULT_LABELS, ...labels }
  const titleText = mergedLabels.title(items.length)
  const first = items[0]
  const firstDomain = domainFromHref(safeHref(first.url)) || first.domain?.trim() || undefined

  let triggerText: string
  if (typeof label === 'string' && label.trim().length > 0) {
    triggerText = label
  } else if (typeof index === 'number' && Number.isFinite(index) && index >= 0) {
    triggerText = `[${Math.trunc(index) + 1}]`
  } else {
    triggerText = firstDomain || first.title?.trim() || mergedLabels.untitled
  }

  const extraCount = items.length - 1
  const displayTrigger = extraCount > 0 ? `${triggerText} +${extraCount}` : triggerText

  return (
    <Popover.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>
        <button type="button" className={cn(TRIGGER_CLASSES, className)}>
          <span className="min-w-0 truncate">{displayTrigger}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          aria-label={titleText}
          className="z-50 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-md border border-border bg-surface p-3 text-fg shadow-float outline-none data-[state=open]:animate-[select-in_120ms_ease-out]"
        >
          <div className="mb-2 min-w-0 truncate text-xs font-medium text-fg-muted">{titleText}</div>
          <ul className="m-0 list-none space-y-1.5 p-0">
            {items.map((item, itemIndex) => {
              const href = safeHref(item.url)
              const domain = item.domain?.trim() || domainFromHref(href) || undefined
              const title = item.title?.trim() || domain || mergedLabels.untitled
              const content = (
                <>
                  <span className="min-w-0 truncate text-xs font-medium text-fg">{title}</span>
                  {(domain || item.author || item.publishedAt) && (
                    <span className="flex min-w-0 items-center gap-1.5 overflow-hidden text-[11px] text-fg-subtle">
                      {domain && <span className="min-w-0 truncate">{domain}</span>}
                      {item.author && <span className="min-w-0 truncate">{item.author}</span>}
                      {item.publishedAt && <span className="min-w-0 truncate">{item.publishedAt}</span>}
                    </span>
                  )}
                  {item.snippet && (
                    <span className="line-clamp-2 min-w-0 text-xs leading-relaxed text-fg-muted [overflow-wrap:anywhere]">
                      {item.snippet}
                    </span>
                  )}
                </>
              )

              return (
                <li key={itemIndex} className="min-w-0 overflow-hidden rounded-md border border-border bg-surface px-2.5 py-2">
                  {href ? (
                    <a
                      href={href}
                      className={cn(ITEM_BOX_CLASSES, 'hover:underline')}
                      {...(isExternalHttp(href)
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                    >
                      {content}
                    </a>
                  ) : (
                    <div className={ITEM_BOX_CLASSES}>{content}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
