import type { ReactNode } from 'react'
import { cn } from '../../cn'

export interface MessageProps {
  /** 消息来源：user 靠右限宽气泡 / assistant 通栏 / system 居中弱提示 */
  from: 'user' | 'assistant' | 'system'
  /** 消息正文（由调用方组合 Markdown、ToolCall、Reasoning、Sources 等） */
  children: ReactNode
  /** 正文上方的元信息行（模型名、时间戳、头像名等） */
  header?: ReactNode
  /** 正文下方的动作行（复制、重试、点赞等，由调用方保证键盘可达） */
  actions?: ReactNode
  /** 只追加布局类 */
  className?: string
}

const SHELL_CLASSES: Record<MessageProps['from'], string> = {
  user: 'flex flex-col items-end',
  assistant: 'flex flex-col items-stretch',
  system: 'flex flex-col items-center',
}

const BODY_CLASSES: Record<MessageProps['from'], string> = {
  user: 'max-w-[85%] rounded-lg bg-accent-soft px-3 py-2 text-sm leading-6 text-fg',
  assistant: 'min-w-0 w-full text-sm leading-6 text-fg',
  system: 'max-w-full rounded-md bg-surface-hover px-2.5 py-1 text-xs leading-5 text-fg-muted',
}

/**
 * 消息壳：按 from 决定布局，不加多余 role（外层 MessageList 已提供 role="log"）。
 * assistant 通栏不限窄宽，避免表格与代码块被气泡挤压；颜色全走语义 token。
 */
export function Message({ from, children, header, actions, className }: MessageProps) {
  return (
    <div
      data-from={from}
      className={cn('min-w-0 gap-1', SHELL_CLASSES[from], className)}
    >
      {header !== undefined && (
        <div className="flex min-w-0 items-center gap-2 text-[11px] text-fg-subtle">
          {header}
        </div>
      )}
      <div className={BODY_CLASSES[from]}>{children}</div>
      {actions !== undefined && (
        <div className="flex min-w-0 items-center gap-2 text-xs text-fg-muted">{actions}</div>
      )}
    </div>
  )
}
