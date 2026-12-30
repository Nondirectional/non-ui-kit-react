import { useState, type ReactNode } from 'react'
import { Disclosure } from './Disclosure'
import { IconCheck, IconClock, IconX } from '../../icons'
import { cn } from '../../cn'

export type AgentStepStatus = 'pending' | 'active' | 'done' | 'error' | 'cancelled'

export interface AgentStepItem {
  id: string
  title: string
  description?: string
  status: AgentStepStatus
}

export interface AgentStepsLabels {
  title: string
  expandRemaining: (hiddenCount: number) => string
  collapseRemaining: string
  statusLabels: Record<AgentStepStatus, string>
}

export interface AgentStepsProps {
  /** 有序步骤列表（纯受控） */
  items: readonly AgentStepItem[]
  /** 头部标题；不传用 labels.title（「执行计划」） */
  title?: ReactNode
  /** 默认全显；超出时显示前 N 条，其余放进 Disclosure 折叠 */
  maxVisible?: number
  /** 覆盖默认文案；statusLabels 逐键浅合并 */
  labels?: Partial<Omit<AgentStepsLabels, 'statusLabels'>> & {
    statusLabels?: Partial<Record<AgentStepStatus, string>>
  }
  /** 只追加布局类 */
  className?: string
}

const DEFAULT_STATUS_LABELS: Record<AgentStepStatus, string> = {
  pending: '待执行',
  active: '进行中',
  done: '已完成',
  error: '失败',
  cancelled: '已取消',
}

const DEFAULT_LABELS: AgentStepsLabels = {
  title: '执行计划',
  expandRemaining: (count) => `展开其余 ${count} 步`,
  collapseRemaining: '收起其余步骤',
  statusLabels: DEFAULT_STATUS_LABELS,
}

const STATUS_CLASSES: Record<AgentStepStatus, string> = {
  pending: 'text-fg-subtle',
  active: 'text-accent',
  done: 'text-success',
  error: 'text-danger',
  cancelled: 'text-fg-subtle',
}

function StatusIcon({ status }: { status: AgentStepStatus }) {
  switch (status) {
    case 'done':
      return <IconCheck size={14} className="shrink-0 text-success" />
    case 'error':
      return <IconX size={14} className="shrink-0 text-danger" />
    case 'cancelled':
      return <IconX size={14} className="shrink-0 text-fg-subtle" />
    case 'pending':
      return <IconClock size={14} className="shrink-0 text-fg-subtle" />
    case 'active':
      return <span aria-hidden className="size-2 shrink-0 rounded-full bg-accent animate-pulse" />
  }
}

/**
 * Agent 计划/步骤列表：一个显式 status 数组组件覆盖 Plan、Todo 与队列场景
 * （activeIndex 表达不了 error / cancelled / 并行分支）。
 * 进度口径：分母 total 排除 cancelled，分子只算 done；total=0 不渲染 progressbar。
 * 颜色全走语义 token，状态同时由图标与文字承载。
 */
export function AgentSteps({ items, title, maxVisible, labels, className }: AgentStepsProps) {
  const [restOpen, setRestOpen] = useState(false)
  const statusLabels = { ...DEFAULT_STATUS_LABELS, ...labels?.statusLabels }
  const resolvedTitle = title ?? labels?.title ?? DEFAULT_LABELS.title
  const expandRemaining = labels?.expandRemaining ?? DEFAULT_LABELS.expandRemaining
  const collapseRemaining = labels?.collapseRemaining ?? DEFAULT_LABELS.collapseRemaining

  const total = items.filter((item) => item.status !== 'cancelled').length
  const done = items.filter((item) => item.status === 'done').length
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)

  const hasMore = maxVisible !== undefined && items.length > maxVisible
  const visible = hasMore ? items.slice(0, maxVisible) : items
  const rest = hasMore ? items.slice(maxVisible) : []

  const renderItem = (item: AgentStepItem) => (
    <li key={item.id} className="flex min-w-0 items-start gap-2 py-1">
      <span className="mt-0.5 flex shrink-0 items-center">
        <StatusIcon status={item.status} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            className={cn(
              'min-w-0 wrap-anywhere text-xs font-medium',
              item.status === 'cancelled' ? 'text-fg-subtle line-through' : 'text-fg',
            )}
          >
            {item.title}
          </span>
          <span className={cn('shrink-0 text-[11px]', STATUS_CLASSES[item.status])}>
            {statusLabels[item.status]}
          </span>
        </div>
        {item.description !== undefined && (
          <p className="mt-0.5 min-w-0 wrap-anywhere text-[11px] leading-relaxed text-fg-muted">
            {item.description}
          </p>
        )}
      </div>
    </li>
  )

  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="min-w-0 truncate text-xs font-medium text-fg">{resolvedTitle}</div>
        <span className="shrink-0 text-[11px] tabular-nums text-fg-muted">
          {done} / {total}
        </span>
      </div>

      {total > 0 && (
        <div
          role="progressbar"
          aria-label="执行进度"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={`${done} / ${total}`}
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover shadow-inset"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}

      {items.length > 0 && (
        <ol className="m-0 mt-2 list-none space-y-0.5 p-0">{visible.map(renderItem)}</ol>
      )}

      {rest.length > 0 && (
        <Disclosure
          variant="plain"
          className="mt-1"
          open={restOpen}
          onOpenChange={setRestOpen}
          summary={
            <span className="text-xs text-fg-muted">
              {restOpen ? collapseRemaining : expandRemaining(rest.length)}
            </span>
          }
        >
          <ol className="m-0 list-none space-y-0.5 p-0">{rest.map(renderItem)}</ol>
        </Disclosure>
      )}
    </div>
  )
}
