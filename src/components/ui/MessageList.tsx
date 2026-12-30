import { Children, useState, type ReactNode } from 'react'
import { Button } from './Button'
import { useStickToBottom } from '../../hooks/useStickToBottom'
import { cn } from '../../cn'

export interface MessageListLabels {
  /** 未贴底时悬浮按钮文案，默认「回到底部」 */
  scrollToBottom: string
}

export interface MessageListProps {
  /** 消息节点列表（通常是一组 <Message>）；空列表时渲染 empty 插槽 */
  children?: ReactNode
  /** 透传 useStickToBottom 的跟随触发依赖；数组长度须在渲染间恒定（React hook 规则） */
  deps?: readonly unknown[]
  /** 距底阈值，默认 24 */
  threshold?: number
  /** 空列表插槽；不传则仅渲染空容器 */
  empty?: ReactNode
  /** 只追加布局类 */
  className?: string
  /** 覆盖默认文案（默认简体中文） */
  labels?: Partial<MessageListLabels>
  /** 滚动容器 aria-label，默认「消息列表」 */
  'aria-label'?: string
}

const DEFAULT_LABELS: MessageListLabels = {
  scrollToBottom: '回到底部',
}

/**
 * 消息列表滚动壳：基于 useStickToBottom 自动跟随流式追加，向上滚动即暂停跟随；
 * 未贴底时右下角悬浮「回到底部」按钮，点击以 smooth 平滑贴底并恢复跟随。
 * 容器自带 role="log"，流式文本无需额外 aria-live。
 */
export function MessageList({
  children,
  deps,
  threshold,
  empty,
  className,
  labels,
  'aria-label': ariaLabel = '消息列表',
}: MessageListProps) {
  const [stuck, setStuck] = useState(true)
  const { containerRef, onScroll, stick } = useStickToBottom({
    deps,
    threshold,
    behavior: 'auto',
    onStuckChange: setStuck,
  })
  const resolvedLabels = { ...DEFAULT_LABELS, ...labels }
  const isEmpty = Children.count(children) === 0

  return (
    <div className={cn('relative min-w-0', className)}>
      <div
        ref={(el) => {
          containerRef.current = el
        }}
        onScroll={onScroll}
        role="log"
        aria-label={ariaLabel}
        className="flex min-w-0 flex-col gap-4 overflow-y-auto px-3 py-4"
      >
        {isEmpty ? empty : children}
      </div>
      {!stuck && !isEmpty && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-end pr-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => stick('smooth')}
            className="pointer-events-auto shadow-card"
          >
            {resolvedLabels.scrollToBottom}
          </Button>
        </div>
      )}
    </div>
  )
}
