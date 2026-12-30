import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { Badge, type BadgeVariant } from './Badge'
import { IconShield } from '../../icons'
import { cn } from '../../cn'

/** 与 ToolCallStatus 的对应成员逐字一致，tool part 状态可直接传入，无需映射 */
export type ApprovalStatus = 'approval-requested' | 'running' | 'done' | 'denied'

export interface ApprovalCardLabels {
  title: string
  approve: string
  alwaysApprove: string
  deny: string
  approvalRequestedReceipt: string
  runningReceipt: string
  doneReceipt: string
  deniedReceipt: string
}

export interface ApprovalCardProps {
  /** 审批状态：等待确认 / 已允许执行中 / 已完成 / 已拒绝 */
  status: ApprovalStatus
  /** 卡片标题；不传用 labels.title，可传具体操作名（如「删除文件」） */
  title?: ReactNode
  description?: ReactNode
  /** 只读等宽展示命令/路径/关键参数摘要 */
  command?: string
  /** 自定义详情（如 DiffView / JsonView / 参数表） */
  details?: ReactNode
  onApprove?: () => void
  /** 不传则不渲染「总是允许」按钮 */
  onAlwaysApprove?: () => void
  onDeny?: () => void
  /** 覆盖默认文案（默认简体中文） */
  labels?: Partial<ApprovalCardLabels>
  /** 只追加布局类 */
  className?: string
}

const DEFAULT_LABELS: ApprovalCardLabels = {
  title: '执行确认',
  approve: '允许本次',
  alwaysApprove: '总是允许',
  deny: '拒绝',
  approvalRequestedReceipt: '等待确认',
  runningReceipt: '已允许，执行中',
  doneReceipt: '已完成',
  deniedReceipt: '已拒绝',
}

type ReceiptStatus = Exclude<ApprovalStatus, 'approval-requested'>

const RECEIPT_VARIANTS: Record<ReceiptStatus, BadgeVariant> = {
  running: 'accent',
  done: 'success',
  denied: 'danger',
}

const RECEIPT_LABEL_KEYS: Record<ReceiptStatus, keyof ApprovalCardLabels> = {
  running: 'runningReceipt',
  done: 'doneReceipt',
  denied: 'deniedReceipt',
}

/**
 * HITL 人工审批与回执卡：request 态展示操作信息与按钮组，离开 request 后按钮整组替换为
 * 回执文案（防重复点击）。用户点击卡片内按钮后焦点移到回执容器而非掉到 body；
 * 外部流式推送导致的状态变化不抢用户当前输入框焦点。
 */
export function ApprovalCard({
  status,
  title,
  description,
  command,
  details,
  onApprove,
  onAlwaysApprove,
  onDeny,
  labels,
  className,
}: ApprovalCardProps) {
  const resolvedLabels = { ...DEFAULT_LABELS, ...labels }
  const isRequest = status === 'approval-requested'
  const pendingFocusRef = useRef(false)
  const receiptRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (isRequest || !pendingFocusRef.current) return
    pendingFocusRef.current = false
    receiptRef.current?.focus()
  }, [isRequest, status])

  const withFocus = (callback?: () => void) => () => {
    if (!callback) return
    pendingFocusRef.current = true
    callback()
  }

  return (
    <div
      className={cn(
        'min-w-0 rounded-md border border-border bg-surface p-3 text-xs text-fg',
        isRequest ? 'shadow-raised' : 'shadow-card',
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <IconShield size={14} className="shrink-0 text-fg-subtle" />
        <span className="min-w-0 truncate font-medium text-fg">
          {title ?? resolvedLabels.title}
        </span>
        <Badge variant={isRequest ? 'warning' : RECEIPT_VARIANTS[status]} dot className="shrink-0">
          {isRequest
            ? resolvedLabels.approvalRequestedReceipt
            : resolvedLabels[RECEIPT_LABEL_KEYS[status]]}
        </Badge>
      </div>

      {description !== undefined && (
        <div className="mt-2 min-w-0 leading-relaxed text-fg-muted">{description}</div>
      )}
      {command !== undefined && (
        <pre className="mt-2 overflow-auto rounded-md border border-border bg-surface-hover p-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-fg-muted shadow-inset">
          {command}
        </pre>
      )}
      {details !== undefined && <div className="mt-2 min-w-0">{details}</div>}

      {isRequest ? (
        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
          {onApprove && (
            <Button type="button" variant="primary" size="sm" onClick={withFocus(onApprove)}>
              {resolvedLabels.approve}
            </Button>
          )}
          {onAlwaysApprove && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={withFocus(onAlwaysApprove)}
            >
              {resolvedLabels.alwaysApprove}
            </Button>
          )}
          {onDeny && (
            <Button type="button" variant="danger-text" size="sm" onClick={withFocus(onDeny)}>
              {resolvedLabels.deny}
            </Button>
          )}
        </div>
      ) : (
        <div
          ref={receiptRef}
          tabIndex={-1}
          className="mt-3 min-w-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="text-fg-muted">{resolvedLabels[RECEIPT_LABEL_KEYS[status]]}</span>
        </div>
      )}
    </div>
  )
}
