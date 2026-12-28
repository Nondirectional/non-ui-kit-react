import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Disclosure } from './Disclosure'
import { IconBrain } from '../../icons'
import { cn } from '../../cn'

export interface ReasoningLabels {
  /** 流式进行中的标题，默认「正在思考…」 */
  streaming: string
  /** 流结束后的标题，默认「思考过程」 */
  idle: string
}

export interface ReasoningProps {
  /** 由调用方组合的思考正文（如 <Markdown> 或纯文本） */
  children: ReactNode
  /** 是否处于流式思考中，默认 false */
  isStreaming?: boolean
  /** 受控展开态（传了即受控：组件只发 onOpenChange 请求，不私自改状态） */
  open?: boolean
  /** 非受控初始展开态；未传时跟随初始 isStreaming */
  defaultOpen?: boolean
  /** 展开态变化回调（受控模式下亦用于接收自动展开/收起请求） */
  onOpenChange?: (open: boolean) => void
  /** 仅对本次由组件自动展开的块在流结束后延迟收起，默认 true */
  autoClose?: boolean
  /** 自动收起延迟毫秒数，默认 1000 */
  autoCloseDelay?: number
  /** 外部思考耗时（秒）；传入时优先展示 */
  duration?: number
  /** 耗时文案格式化，默认 s => `已思考 ${s} 秒` */
  formatDuration?: (seconds: number) => string
  /** 透传 Disclosure 外壳变体，默认 plain */
  variant?: 'plain' | 'card'
  /** 覆盖默认文案 */
  labels?: Partial<ReasoningLabels>
  /** 只追加布局类 */
  className?: string
}

const DEFAULT_LABELS: ReasoningLabels = {
  streaming: '正在思考…',
  idle: '思考过程',
}

const defaultFormatDuration = (seconds: number) => `已思考 ${seconds} 秒`

/**
 * 思考过程折叠块：自动展开/延迟收起遵循「用户操作优先」。
 * - 只有本次由组件自动展开的块才会在流结束后延迟收起；
 * - 用户手动展开/收起后立即取消自动收起并停止后续自动改动；
 * - 受控 open 时组件不私自改状态，仅通过 onOpenChange 发出自动展开/收起请求。
 */
export function Reasoning({
  children,
  isStreaming = false,
  open,
  defaultOpen,
  onOpenChange,
  autoClose = true,
  autoCloseDelay = 1000,
  duration,
  formatDuration = defaultFormatDuration,
  variant = 'plain',
  labels,
  className,
}: ReasoningProps) {
  const controlled = open !== undefined
  const [innerOpen, setInnerOpen] = useState(defaultOpen ?? (isStreaming && !controlled))
  const [elapsed, setElapsed] = useState(0)
  const [hasStreamed, setHasStreamed] = useState(isStreaming)
  const wasAutoOpened = useRef(!controlled && defaultOpen === undefined && isStreaming && autoClose)
  const userInteracted = useRef(false)
  const autoCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prevStreaming = useRef(isStreaming)
  const onOpenChangeRef = useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange

  const cancelAutoClose = () => {
    if (autoCloseTimer.current !== null) {
      clearTimeout(autoCloseTimer.current)
      autoCloseTimer.current = null
    }
  }

  useEffect(() => () => cancelAutoClose(), [])

  useEffect(() => {
    const prev = prevStreaming.current
    prevStreaming.current = isStreaming
    if (prev === isStreaming) return

    if (isStreaming) {
      setHasStreamed(true)
      cancelAutoClose()
      if (userInteracted.current) return
      if (controlled) {
        if (!open) {
          wasAutoOpened.current = true
          onOpenChangeRef.current?.(true)
        }
      } else if (!innerOpen) {
        wasAutoOpened.current = true
        setInnerOpen(true)
        onOpenChangeRef.current?.(true)
      }
      return
    }

    if (!wasAutoOpened.current || !autoClose || userInteracted.current) return
    if (controlled) {
      wasAutoOpened.current = false
      onOpenChangeRef.current?.(false)
      return
    }
    autoCloseTimer.current = setTimeout(() => {
      autoCloseTimer.current = null
      if (userInteracted.current) return
      setInnerOpen(false)
      wasAutoOpened.current = false
      onOpenChangeRef.current?.(false)
    }, autoCloseDelay)
  }, [isStreaming, controlled, autoClose, autoCloseDelay, open, innerOpen])

  useEffect(() => {
    if (!isStreaming || duration !== undefined) return
    const start = Date.now()
    setElapsed(0)
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000))
    }, 1000)
    return () => clearInterval(timer)
  }, [isStreaming, duration])

  const seconds = duration ?? (hasStreamed ? elapsed : undefined)
  const resolvedLabels = { ...DEFAULT_LABELS, ...labels }
  const expanded = controlled ? open : innerOpen

  const handleOpenChange = (next: boolean) => {
    // 程序化写 <details open> 也会触发原生 toggle 回响；值与当前展开态一致时不当作用户操作
    if (next === expanded) return
    cancelAutoClose()
    userInteracted.current = true
    wasAutoOpened.current = false
    if (!controlled) setInnerOpen(next)
    onOpenChange?.(next)
  }

  return (
    <Disclosure
      variant={variant}
      open={expanded}
      onOpenChange={handleOpenChange}
      className={cn('min-w-0', className)}
      summary={
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <IconBrain size={14} className="shrink-0 text-fg-subtle" />
          <span className="min-w-0 truncate text-xs font-medium text-fg-muted">
            {isStreaming ? resolvedLabels.streaming : resolvedLabels.idle}
          </span>
          {seconds !== undefined && (
            <span className="shrink-0 text-[11px] text-fg-subtle">
              {formatDuration(seconds)}
            </span>
          )}
        </span>
      }
    >
      <div className="min-w-0 text-xs leading-relaxed text-fg-muted">{children}</div>
    </Disclosure>
  )
}
