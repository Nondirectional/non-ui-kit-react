import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { cn } from '../../cn'
import { IconAlertTriangle, IconCheck, IconChevronDown, IconInfo, IconX } from '../../icons'
import { useToastSwipe } from './useToastSwipe'

export type ToastPosition = `${'top' | 'bottom'}-${'left' | 'center' | 'right'}`

interface StackOptions {
  position: ToastPosition
  swipeToDismiss: boolean
}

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

export function ToastProvider({
  children,
  position = 'top-center',
  swipeToDismiss = true,
}: { children: ReactNode } & Partial<StackOptions>) {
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
      {toasts.length > 0 && (
        <ToastStack items={toasts} dismiss={dismiss} position={position} swipeToDismiss={swipeToDismiss} />
      )}
    </ToastContext.Provider>
  )
}

const focusStyle = 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus'
type Dismiss = (id: number) => void

function ToastStack({
  items,
  dismiss,
  position,
  swipeToDismiss,
}: StackOptions & { items: ToastItem[]; dismiss: Dismiss }) {
  const bottom = position.startsWith('bottom')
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

  const toggle = multiple && (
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
        'starting:motion-safe:opacity-0 motion-safe:transition-opacity motion-safe:duration-300',
        'pointer-events-auto flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg shadow-card hover:bg-surface-hover',
      )}
    >
      {expanded ? '收起' : '展开'} {items.length} 条消息
      <IconChevronDown size={14} className={expanded !== bottom ? 'rotate-180' : ''} />
    </button>
  )

  return (
    <section
      aria-label="消息通知"
      data-position={position}
      className={cn(
        'pointer-events-none fixed z-[60] flex max-w-sm items-center gap-2',
        // 首次出现时移动整个堆叠，避免卡片被滚动容器的边缘裁切。
        'motion-safe:transition-[translate] motion-safe:duration-[400ms] motion-safe:ease-[cubic-bezier(.22,.65,.25,1)]',
        bottom ? 'starting:motion-safe:translate-y-7' : 'starting:motion-safe:-translate-y-7',
        'left-[calc(1rem+env(safe-area-inset-left))] right-[calc(1rem+env(safe-area-inset-right))]',
        'max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))]',
        bottom
          ? 'bottom-[calc(1rem+env(safe-area-inset-bottom))] flex-col-reverse'
          : 'top-[calc(1rem+env(safe-area-inset-top))] flex-col',
        !position.endsWith('left') && 'ml-auto',
        !position.endsWith('right') && 'mr-auto',
      )}
    >
      {/* toggle 在 list 前：flex-col（顶部）贴屏幕顶边，flex-col-reverse（底部）贴屏幕底边，展开时均固定不跳动 */}
      {toggle}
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
        className={cn(
          'pointer-events-auto flex w-full overflow-y-auto overscroll-contain rounded-xl shadow-raised',
          'starting:motion-safe:shadow-none motion-safe:transition-shadow motion-safe:duration-[380ms]',
          bottom ? 'flex-col-reverse' : 'flex-col',
        )}
      >
        {items.map((item, index) => (
          <ToastCard
            key={item.id}
            item={item}
            bottom={bottom}
            swipeToDismiss={swipeToDismiss}
            dismiss={dismiss}
            paused={expanded || hidden || toggleFocused}
            expanded={expanded}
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
  expanded,
  bottom,
  swipeToDismiss,
}: {
  expanded: boolean
  bottom: boolean
  swipeToDismiss: boolean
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
  const close = useCallback(
    (offset = 0) => {
      const node = card.current
      if (!node?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        dismiss(id)
        return
      }
      setClosing(item)
      const animation = node.animate(
        offset
          ? [
              { transform: 'translateX(' + offset + 'px)' },
              { opacity: 0, transform: offset > 0 ? 'translateX(105%)' : 'translateX(-105%)' },
            ]
          : [
              { opacity: 1 },
              {
                opacity: 0,
                transform: bottom ? 'translateY(14px) scale(.98)' : 'translateY(-14px) scale(.98)',
              },
            ],
        {
          duration: offset ? 160 : 220,
          easing: offset ? 'ease-out' : 'cubic-bezier(.4,0,.6,1)',
          fill: 'forwards',
        },
      )
      animation.onfinish = animation.oncancel = () => dismiss(id)
    },
    [dismiss, id, item, bottom],
  )
  const { handlers, dragging, offset } = useToastSwipe(swipeToDismiss, close)

  useEffect(() => {
    if (dragging || closing || paused || kind === 'loading' || remaining.current === Infinity) return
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
  }, [dragging, paused, closing, kind, close])

  // 保留后层的播报语义，但隐藏操作控件，避免 Tab 进入被遮挡的卡片。
  return (
    <div
      inert={!!closing}
      className={cn(
        'relative grid shrink-0 starting:motion-safe:opacity-0 motion-safe:transition-[grid-template-rows,scale,opacity,translate] motion-safe:ease-[cubic-bezier(.32,.15,.25,1)]',
        // 折叠时仅让每层露出的边缘占位，避免新旧卡片同时撑高列表。
        expanded ? 'motion-safe:duration-300' : 'motion-safe:duration-[380ms]',
        depth === 0 && 'z-30 grid-rows-[1fr] starting:motion-safe:scale-[.98]',
        depth === 0 &&
          (bottom
            ? 'starting:motion-safe:not-only:translate-y-4'
            : 'starting:motion-safe:not-only:-translate-y-4'),
        depth === 0 && (bottom ? 'not-first:mb-2' : 'not-first:mt-2'),
        // 0fr/1fr 轨道过渡高度；内层 min-h-2 让折叠时保留 8px 露出边缘。
        depth > 0 && 'pointer-events-none grid-rows-[0fr] overflow-hidden',
        (depth === 1 || depth === 2) && 'min-h-2',
        depth === 1 && 'z-20 scale-x-95 motion-safe:delay-75',
        depth === 2 && 'z-10 scale-x-90 motion-safe:delay-150',
        depth > 2 && 'opacity-0',
      )}
    >
      <div
        className={cn(
          depth === 1 || depth === 2 ? 'min-h-2 overflow-hidden' : 'min-h-0 overflow-hidden',
          // 顶部堆叠露出后层卡片的下边缘，与底部堆叠的上边缘对称。
          !bottom && (depth === 1 || depth === 2) && 'flex flex-col justify-end [&>*]:shrink-0',
        )}
      >
        <div
          role={closing ? undefined : meta.role}
          ref={depth ? null : card}
          {...(!closing && (!depth || dragging) ? handlers : {})}
          style={{
            touchAction: swipeToDismiss ? 'pan-y pinch-zoom' : undefined,
            transform: offset ? 'translateX(' + offset + 'px)' : undefined,
          }}
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-xl border bg-surface p-3 text-sm text-fg shadow-card',
            swipeToDismiss && 'select-none',
            !dragging && !closing && 'motion-safe:transition-transform motion-safe:duration-200',
            depth ? 'border-border' : meta.border,
            depth > 0 && 'h-[3.375rem] overflow-hidden [&>*]:opacity-0 motion-safe:[&>*]:transition-opacity',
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
    </div>
  )
}

/** 在 ToastProvider 内使用；返回稳定引用对象。 */
export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast 必须在 ToastProvider 内使用')
  return api
}
