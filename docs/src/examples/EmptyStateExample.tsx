import { useEffect, useRef, useState } from 'react'
import { Button, EmptyState } from '@non/ui'

export default function EmptyStateExample() {
  const [created, setCreated] = useState(false)
  const actionRef = useRef<HTMLButtonElement>(null)
  const shouldFocusActionRef = useRef(false)

  useEffect(() => {
    if (!shouldFocusActionRef.current) return
    shouldFocusActionRef.current = false
    actionRef.current?.focus()
  }, [created])

  function handleToggle(nextCreated: boolean) {
    shouldFocusActionRef.current = true
    setCreated(nextCreated)
  }

  return (
    <div
      className="w-full rounded-md border border-border bg-bg"
      aria-live="polite"
    >
      {created ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="font-medium text-fg">试运行订单</p>
            <p className="mt-1 text-xs text-fg-muted">
              2 杯桂花冷萃 · 预计 10 分钟后取餐
            </p>
          </div>
          <Button
            ref={actionRef}
            size="sm"
            variant="secondary"
            onClick={() => handleToggle(false)}
          >
            清除示例订单
          </Button>
        </div>
      ) : (
        <EmptyState
          title="暂无待处理订单"
          description="新订单到达后会显示在这里，也可以先创建一条示例订单。"
          action={
            <Button
              ref={actionRef}
              size="sm"
              variant="primary"
              onClick={() => handleToggle(true)}
            >
              新增示例订单
            </Button>
          }
        />
      )}
    </div>
  )
}
