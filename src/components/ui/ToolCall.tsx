import type { ReactNode } from 'react'
import { Disclosure } from './Disclosure'
import { Badge, type BadgeVariant } from './Badge'
import { JsonView } from './JsonView'
import { IconSliders } from '../../icons'
import { cn } from '../../cn'
import type { ToolCallStatus } from '../../chat/streamReducer'

export interface ToolCallLabels {
  /** 入参区块标题，默认「参数」 */
  parameters: string
  /** 出参区块标题，默认「结果」 */
  result: string
  /** 6 态状态文案（默认简体中文） */
  statusLabels: Record<ToolCallStatus, string>
}

export interface ToolCallProps {
  /** 工具名 */
  toolName: string
  /** 与 src/chat/streamReducer 共用的 6 态工具状态 */
  status: ToolCallStatus
  /** 已落定的入参（流式未结束时通常不传，改传 inputText） */
  input?: unknown
  /** 工具返回值 */
  output?: unknown
  /** 失败或被中断的原因 */
  errorText?: string
  /** input-streaming 时的原始参数片段；不二次 JSON.stringify */
  inputText?: string
  /** 折叠行右侧摘要 chip（如搜索词、文件路径） */
  summary?: ReactNode
  /** 受控展开态（传了即受控） */
  open?: boolean
  /** 非受控初始展开态，默认 false */
  defaultOpen?: boolean
  /** 展开态变化回调 */
  onOpenChange?: (open: boolean) => void
  /** 传入时替换默认 body（入参/出参/错误区），折叠行保持不变 */
  children?: ReactNode
  /** 覆盖默认文案；statusLabels 逐键浅合并 */
  labels?: Partial<Omit<ToolCallLabels, 'statusLabels'>> & {
    statusLabels?: Partial<Record<ToolCallStatus, string>>
  }
  /** 只追加布局类 */
  className?: string
}

const DEFAULT_STATUS_LABELS: Record<ToolCallStatus, string> = {
  'input-streaming': '参数生成中',
  running: '执行中',
  'approval-requested': '待确认',
  denied: '已拒绝',
  done: '已完成',
  error: '失败',
}

const DEFAULT_LABELS: ToolCallLabels = {
  parameters: '参数',
  result: '结果',
  statusLabels: DEFAULT_STATUS_LABELS,
}

const STATUS_VARIANTS: Record<ToolCallStatus, BadgeVariant> = {
  'input-streaming': 'accent',
  running: 'accent',
  'approval-requested': 'warning',
  denied: 'neutral',
  done: 'success',
  error: 'danger',
}

/**
 * 工具调用卡：基于 Disclosure 的可折叠卡片，状态与流式状态机共用 ToolCallStatus。
 * - input-streaming 时原样渲染 inputText 片段（不二次 JSON.stringify）；
 * - input / output 走 JsonView，errorText 走独立错误块；
 * - 传 children 可替换默认 body，便于业务渲染自定义结果卡片。
 * 颜色全走语义 token，状态同时由圆点、徽标变体与文字承载。
 */
export function ToolCall({
  toolName,
  status,
  input,
  output,
  errorText,
  inputText,
  summary,
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  labels,
  className,
}: ToolCallProps) {
  const statusLabels = { ...DEFAULT_STATUS_LABELS, ...labels?.statusLabels }
  const parametersLabel = labels?.parameters ?? DEFAULT_LABELS.parameters
  const resultLabel = labels?.result ?? DEFAULT_LABELS.result

  const body = (
    <div className="space-y-2">
      {status === 'input-streaming' &&
        (inputText ? (
          <pre className="overflow-auto rounded-md border border-border bg-surface-hover p-2 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all text-fg-muted shadow-inset">
            {inputText}
          </pre>
        ) : (
          <p className="text-xs text-fg-muted">{statusLabels['input-streaming']}…</p>
        ))}
      {input !== undefined && (
        <JsonView value={input} label={parametersLabel} tag={toolName} />
      )}
      {status === 'done' && output !== undefined && (
        <JsonView value={output} label={resultLabel} />
      )}
      {status === 'error' && errorText && (
        <div
          role="alert"
          className="rounded-md border border-border bg-surface-hover px-2.5 py-2 text-xs leading-relaxed text-danger shadow-inset"
        >
          {errorText}
        </div>
      )}
    </div>
  )

  return (
    <Disclosure
      variant="card"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      className={cn('min-w-0', className)}
      summary={
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <IconSliders size={14} className="shrink-0 text-fg-subtle" />
          <span title={toolName} className="min-w-0 max-w-full truncate font-mono text-xs text-fg">
            {toolName}
          </span>
          <Badge variant={STATUS_VARIANTS[status]} dot className="shrink-0">
            {statusLabels[status]}
          </Badge>
          {summary !== undefined && (
            <span className="hidden min-w-0 truncate text-[11px] text-fg-subtle sm:inline">
              {summary}
            </span>
          )}
        </span>
      }
    >
      {children !== undefined ? children : body}
    </Disclosure>
  )
}
