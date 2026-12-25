import { useRef, useState } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

interface Gesture {
  id: number
  x: number
  y: number
  start: number
  axis?: 'x' | 'y'
}

type CardEvent = PointerEvent<HTMLDivElement>

function track(gesture: Gesture, event: CardEvent) {
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 5) {
    gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
  }
  return dx
}

/** 锁定首个明确方向。即使浏览器在拖动后派发 click，也只响应轻点。 */
export function useToastSwipe(enabled: boolean, close: (offset: number) => void) {
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [offset, setOffset] = useState(0)

  function onPointerDown(event: CardEvent) {
    if (event.button !== 0 || event.isPrimary === false || gesture.current) return
    suppressClick.current = false
    if ((event.target as Element).closest('button')) return
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: event.timeStamp,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setDragging(true)
  }

  function onPointerMove(event: CardEvent) {
    const active = gesture.current
    if (!active || active.id !== event.pointerId) return
    const dx = track(active, event)
    if (enabled && active.axis === 'x') setOffset(dx)
  }

  function finish(event: CardEvent) {
    const active = gesture.current
    if (!active || active.id !== event.pointerId) return
    gesture.current = null
    setDragging(false)
    setOffset(0)
    const cancelled = event.type !== 'pointerup'
    const dx = track(active, event)
    suppressClick.current = cancelled || !!active.axis
    if (cancelled || !enabled || active.axis !== 'x') return
    const distance = Math.abs(dx)
    const elapsed = Math.max(1, event.timeStamp - active.start)
    if (distance >= 45 || (distance >= 16 && distance / elapsed >= 0.5)) close(dx)
  }

  return {
    dragging,
    offset: enabled ? offset : 0,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: finish,
      onClick(event: MouseEvent<HTMLDivElement>) {
        if ((event.target as Element).closest('button') || !suppressClick.current) close(0)
      },
    },
  }
}
