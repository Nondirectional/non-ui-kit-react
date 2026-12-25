import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { cn } from '../../cn'
import { IconAlertTriangle, IconCheck, IconChevronDown, IconInfo, IconX } from '../../icons'

export interface ToastOptions {
  /** 显示在消息下方的补充说明。 */
  description?: string
  /** 毫秒，默认 3500。Infinity 保持显示直到手动关闭。 */
  duration?: number
  /** 点击后关闭当前消息并执行回调。 */
  action?: { label: string; onClick: () => void }
}

interface Notify {
  /** 保留单参数重载，兼容 messages.forEach(toast.info) 等回调。 */
  (message: string): void
  (message: string, options?: ToastOptions): void
}

export interface ToastApi {
  /** 错误和警告使用 alert，成功和信息使用 status。 */
  error: Notify
  success: Notify
  info: Notify
  warning: Notify
  /** 原位更新处理结果，返回传入的 Promise。 */
  promise<T>(task: Promise<T>, messages: { loading: string; success: string; error: string }): Promise<T>
}

const ToastContext = createContext<ToastApi | null>(null)
const TOAST_MS = 3500
const KIND_META = {
  error: { role: 'alert', border: 'border-danger', icon: 'text-danger', Icon: IconX },
  success: { role: 'status', border: 'border-success', icon: 'text-success', Icon: IconCheck },
  info: { role: 'status', border: 'border-fg-subtle', icon: 'text-fg-subtle', Icon: IconInfo },
  warning: { role: 'alert', border: 'border-warning', icon: 'text-warning', Icon: IconAlertTriangle },
  loading: { role: 'status', border: 'border-fg-subtle', icon: 'text-fg-subtle', Icon: IconInfo },
}

interface ToastItem extends ToastOptions {
  id: number
  kind: keyof typeof KIND_META
  message: string
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const seq = useRef(0)
  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const api = useMemo<ToastApi>(() => {
    function push(kind: ToastItem['kind'], message: string, options?: ToastOptions) {
      const item = { ...options, id: ++seq.current, kind, message }
      setToasts((prev) => [item, ...prev])
      return item.id
    }

    return {
      error(message: string, options?: ToastOptions) {
        push('error', message, options)
      },
      success(message: string, options?: ToastOptions) {
        push('success', message, options)
      },
      info(message: string, options?: ToastOptions) {
        push('info', message, options)
      },
      warning(message: string, options?: ToastOptions) {
        push('warning', message, options)
      },
      promise(task, messages) {
        const id = push('loading', messages.loading)
        function settle(kind: 'success' | 'error') {
          setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, kind, message: messages[kind] } : t)))
        }
        task.then(
          () => settle('success'),
          () => settle('error'),
        )
        return task
      },
    }
  }, [])

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toasts.length > 0 && <ToastStack items={toasts} dismiss={dismiss} />}
    </ToastContext.Provider>
  )
}

const focusStyle = 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
type Dismiss = (id: number) => void

function ToastStack({ items, dismiss }: { items: ToastItem[]; dismiss: Dismiss }) {
  const [hidden, setHidden] = useState(() => document.hidden)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [toggleFocused, setToggleFocused] = useState(false)
  const expanded = hovered || focused || pinned
  const multiple = items.length > 1
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sync = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  // 移除聚焦的节点时，浏览器可能不派发 blur。
  useEffect(() => {
    if (!list.current?.contains(document.activeElement)) setFocused(false)
    if (!multiple) {
      setPinned(false)
      setToggleFocused(false)
    }
  }, [items, multiple])

  return (
    <section
      aria-label="消息通知"
      className="pointer-events-none fixed inset-x-0 top-4 z-[60] mx-auto flex max-h-[calc(100dvh-2rem)] w-[min(24rem,calc(100%-2rem))] flex-col items-center"
    >
      {multiple && (
        <button
          type="button"
          aria-expanded={expanded}
          onFocus={() => setToggleFocused(true)}
          onBlur={() => setToggleFocused(false)}
          onClick={(event) => {
            setPinned(!expanded)
            if (event.detail) event.currentTarget.blur()
          }}
          className={cn(
            focusStyle,
            'pointer-events-auto mb-2 flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg shadow-md hover:bg-surface-hover',
          )}
        >
          {expanded ? '收起' : '展开'} {items.length} 条消息
          <IconChevronDown size={14} className={expanded ? 'rotate-180' : ''} />
        </button>
      )}
      <div
        ref={list}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setHovered(true)
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
        }}
        className="pointer-events-auto w-full overflow-y-auto overscroll-contain rounded-xl shadow-lg"
      >
        {items.map((item, index) => (
          <ToastCard
            key={item.id}
            item={item}
            dismiss={dismiss}
            paused={expanded || hidden || toggleFocused}
            depth={expanded ? 0 : index}
          />
        ))}
      </div>
    </section>
  )
}

function ToastCard({
  item,
  dismiss,
  paused,
  depth,
}: {
  item: ToastItem
  dismiss: Dismiss
  paused: boolean
  depth: number
}) {
  // 退场时冻结文案，避免此时完成的任务闪现结果。
  const [closing, setClosing] = useState<ToastItem | null>(null)
  const { id, message, kind, description, action, duration = TOAST_MS } = closing ?? item
  const meta = KIND_META[kind]
  const remaining = useRef(duration)
  const card = useRef<HTMLDivElement>(null)
  const close = useCallback(() => {
    const node = card.current
    if (!node?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dismiss(id)
      return
    }
    setClosing(item)
    const animation = node.animate(
      [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px) scale(.98)' }],
      { duration: 140, fill: 'forwards' },
    )
    animation.onfinish = animation.oncancel = () => dismiss(id)
  }, [dismiss, id, item])

  useEffect(() => {
    if (closing || paused || kind === 'loading' || remaining.current === Infinity) return
    // 浏览器定时器上限为有符号 32 位毫秒数，超长时长分段等待。
    const start = Date.now()
    let timer: ReturnType<typeof setTimeout>
    function schedule() {
      const left = remaining.current - (Date.now() - start)
      timer = left > 0x7fffffff ? setTimeout(schedule, 0x7fffffff) : setTimeout(close, left)
    }
    schedule()
    return () => {
      clearTimeout(timer)
      remaining.current -= Date.now() - start
    }
  }, [paused, closing, kind, close])

  // 保留后层的播报语义，但隐藏操作控件，避免 Tab 进入被遮挡的卡片。
  return (
    <div
      inert={!!closing}
      className={cn(
        'relative grid motion-safe:transition-[grid-template-rows,scale,opacity] motion-safe:duration-200',
        depth === 0 &&
          'not-first:mt-2 grid-rows-[1fr] starting:motion-safe:opacity-0 starting:motion-safe:scale-95',
        depth === 1 && 'grid-rows-[0fr] scale-x-95',
        depth === 2 && 'grid-rows-[0fr] scale-x-90',
        depth > 2 && 'grid-rows-[0fr] opacity-0',
      )}
      onClick={() => {
        if (!depth && !closing) close()
      }}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          role={closing ? undefined : meta.role}
          ref={depth ? null : card}
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-xl border bg-surface p-3 text-sm text-fg shadow-sm',
            meta.border,
          )}
        >
          {kind === 'loading' ? (
            <span
              aria-hidden
              className="mt-1 size-4 shrink-0 rounded-full border-2 border-fg-subtle border-t-transparent motion-safe:animate-spin"
            />
          ) : (
            <meta.Icon size={18} className={cn('mt-0.5 shrink-0', meta.icon)} />
          )}
          <div className="min-w-0 flex-1 self-center [overflow-wrap:anywhere]">
            <div className="font-medium">{message}</div>
            {description && <div className="mt-1 text-xs text-fg-muted">{description}</div>}
            {!depth && action && (
              <button
                type="button"
                className={cn(
                  focusStyle,
                  'mt-2 max-w-full rounded-md bg-fg px-3 py-1 text-xs font-medium text-surface',
                )}
                onClick={(event) => {
                  event.stopPropagation()
                  close()
                  action.onClick()
                }}
              >
                {action.label}
              </button>
            )}
          </div>
          {!depth && (
            <button
              type="button"
              aria-label="关闭消息"
              className={cn(
                focusStyle,
                'flex size-7 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-bg hover:text-fg',
              )}
            >
              <IconX size={14} />
            </button>
          )}
        </div>
      </div>
      {depth > 0 && depth <= 2 && (
        <div className="h-2 rounded-b-xl border-x border-b border-border bg-surface shadow-sm" />
      )}
    </div>
  )
}

/** 在 ToastProvider 内使用；返回稳定引用对象。 */
export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast 必须在 ToastProvider 内使用')
  return api
}
