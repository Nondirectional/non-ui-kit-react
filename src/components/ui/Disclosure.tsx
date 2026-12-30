import { useState } from 'react'
import type { DetailsHTMLAttributes, ReactNode } from 'react'
import { IconChevronDown } from '../../icons'
import { cn } from '../../cn'

export interface DisclosureProps
  extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'open' | 'onToggle'> {
  /** summary 区内容（标题行） */
  summary: ReactNode
  /** 展开后的内容 */
  children: ReactNode
  /** 非受控初始展开态，默认 false */
  defaultOpen?: boolean
  /** 受控展开态（传了即受控） */
  open?: boolean
  /** 展开态变化回调（受控时需由调用方回写 open） */
  onOpenChange?: (open: boolean) => void
  /** summary 行右侧操作槽（点击不触发折叠） */
  actions?: ReactNode
  /** plain：无外壳；card：描边卡片（用于工具卡/思考卡外壳） */
  variant?: 'plain' | 'card'
  /** 内容区追加类 */
  contentClassName?: string
}

const SUMMARY_CLASSES: Record<'plain' | 'card', string> = {
  plain: 'flex cursor-pointer list-none items-center gap-2 py-1 text-xs font-medium text-fg [&::-webkit-details-marker]:hidden',
  card: 'flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-xs font-medium text-fg [&::-webkit-details-marker]:hidden',
}

const CONTENT_CLASSES: Record<'plain' | 'card', string> = {
  plain: 'pt-2',
  card: 'border-t border-border px-3 py-2',
}

/**
 * 折叠面板（原生 details/summary 语义）：零状态、键盘可操作、SEO 内容仍在
 * DOM 内。summary 右侧自带旋转 chevron，actions 槽可放复制/状态等小操作。
 * 受控（open + onOpenChange）与非受控（defaultOpen）均支持；颜色全走语义 token。
 */
export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  open,
  onOpenChange,
  actions,
  variant = 'plain',
  className,
  contentClassName,
  ...rest
}: DisclosureProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen)
  const controlled = open !== undefined
  const expanded = controlled ? open : innerOpen

  return (
    <details
      {...rest}
      open={expanded}
      onToggle={(event) => {
        const next = event.currentTarget.open
        if (!controlled) setInnerOpen(next)
        onOpenChange?.(next)
      }}
      className={cn(
        'group',
        variant === 'card' && 'rounded-md border border-border bg-surface shadow-card',
        className,
      )}
    >
      <summary className={SUMMARY_CLASSES[variant]}>
        <span className="min-w-0 flex-1">{summary}</span>
        {actions && (
          <span className="flex shrink-0 items-center gap-1" onClick={(event) => event.stopPropagation()}>
            {actions}
          </span>
        )}
        <IconChevronDown
          size={14}
          className="shrink-0 text-fg-subtle transition-transform group-open:rotate-180"
        />
      </summary>
      <div className={cn(CONTENT_CLASSES[variant], contentClassName)}>{children}</div>
    </details>
  )
}
