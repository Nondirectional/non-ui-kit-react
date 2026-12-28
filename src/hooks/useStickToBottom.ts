import { useCallback, useLayoutEffect, useRef } from 'react'
import type { RefObject, UIEvent } from 'react'

/** 未传 deps 时的稳定空数组：模块级常量，保证依赖引用跨渲染不变 */
const EMPTY_DEPS: readonly unknown[] = []

export interface UseStickToBottomOptions {
  /** 距底距离小于该值视为「在底部」。默认 24 */
  threshold?: number
  /** 重新跟随的触发依赖；传消息列表引用 / 首条 id 等响应式值。默认 []
   * （数组长度须在渲染间恒定，React hook 规则） */
  deps?: readonly unknown[]
  /** 自动跟随（挂载与 deps 变化）使用的滚动行为，默认 'auto'（流式高频追加不追赶滞后） */
  behavior?: ScrollBehavior
  /** 跟随态布尔值翻转时调用，供「回到底部」按钮显隐等响应式 UI 使用 */
  onStuckChange?: (stuck: boolean) => void
}

export interface StickToBottomApi<TContainer extends HTMLElement = HTMLDivElement> {
  /** 绑定到滚动容器（泛型默认 div，`<div ref={api.containerRef}>` 可直接绑定） */
  containerRef: RefObject<TContainer | null>
  /** 绑到容器 onScroll */
  onScroll: (event: UIEvent<TContainer>) => void
  /** 立即贴底并恢复跟随；可传 behavior 覆盖自动跟随行为（如 'smooth'） */
  stick(behavior?: ScrollBehavior): void
  /** 当前是否处于跟随态（同步读 ref，不触发重渲染） */
  isStuck(): boolean
}

/** 纯函数：距底距离严格小于 threshold 即视为贴底；导出供单测与消费方复用 */
export function isNearBottom(distanceToBottom: number, threshold: number): boolean {
  return distanceToBottom < threshold
}

function distanceToBottom(el: HTMLElement | null): number {
  return el ? el.scrollHeight - el.scrollTop - el.clientHeight : 0
}

/** 把容器自身滚到底（不用 scrollIntoView：它只滚动祖先，不改容器自身 scrollTop） */
function scrollToBottom(el: HTMLElement | null, behavior: ScrollBehavior): void {
  el?.scrollTo({ top: el.scrollHeight, behavior })
}

/**
 * 消息列表「跟随滚动」hook：与消息类型无关，只管阈值判定、跟随状态与贴底滚动。
 * 距底 < threshold（默认 24px）视为在底部并跟随；用户向上滚动即暂停跟随（deps 变化
 * 不再贴底），滚回底部自动恢复。「发消息 / 切会话」的判定属业务，由消费方判定后调
 * `stick(behavior?)` 强制恢复跟随。自动跟随默认 `behavior: 'auto'`，避免流式高频追加
 * 时连续 smooth 滚动追赶滞后；手动 `stick('smooth')` 可获得平滑动画。
 * 跟随态存 ref 不触发重渲染；需要响应式状态用 `onStuckChange`。
 * `useLayoutEffect` 在 DOM 更新后、绘制前贴底，避免闪帧。
 * 泛型 `TContainer` 默认 `HTMLDivElement`，滚动容器不是 div 时传 `<HTMLElement>` 等。
 */
export function useStickToBottom<TContainer extends HTMLElement = HTMLDivElement>(
  options?: UseStickToBottomOptions,
): StickToBottomApi<TContainer> {
  const containerRef = useRef<TContainer | null>(null)
  const stuckRef = useRef(true)
  const threshold = options?.threshold ?? 24
  const defaultBehavior = options?.behavior ?? 'auto'
  const onStuckChange = options?.onStuckChange
  const deps = options?.deps ?? EMPTY_DEPS

  const onScroll = useCallback(() => {
    const next = isNearBottom(distanceToBottom(containerRef.current), threshold)
    if (next === stuckRef.current) return
    stuckRef.current = next
    onStuckChange?.(next)
  }, [threshold, onStuckChange])

  const stick = useCallback(
    (behavior?: ScrollBehavior) => {
      if (!stuckRef.current) {
        stuckRef.current = true
        onStuckChange?.(true)
      }
      scrollToBottom(containerRef.current, behavior ?? defaultBehavior)
    },
    [defaultBehavior, onStuckChange],
  )

  const isStuck = useCallback(() => stuckRef.current, [])

  useLayoutEffect(() => {
    if (stuckRef.current) {
      scrollToBottom(containerRef.current, defaultBehavior)
    }
  }, deps)

  return { containerRef, onScroll, stick, isStuck }
}
