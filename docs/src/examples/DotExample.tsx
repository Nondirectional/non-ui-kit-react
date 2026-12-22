import { useState } from 'react'
import { Button, Dot } from '@non/ui'

const ITEMS = [
  {
    id: 'orders',
    title: '待确认订单',
    detail: '2 笔门店订单等待处理',
    dotLabel: '待确认订单有未读提醒',
  },
  {
    id: 'stock',
    title: '库存提醒',
    detail: '燕麦奶余量低于安全线',
    dotLabel: '库存提醒有未读消息',
  },
] as const

export default function DotExample() {
  const [hasUnread, setHasUnread] = useState(true)

  return (
    <div className="w-full space-y-3">
      <div className="rounded-md border border-border bg-bg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
            <p className="text-sm font-medium text-fg">门店消息</p>
            <p
              className="mt-0.5 text-xs text-fg-muted"
              role="status"
              aria-live="polite"
            >
              {hasUnread ? '2 条未读提醒' : '所有提醒均已读'}
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setHasUnread((value) => !value)}
          >
            {hasUnread ? '全部标为已读' : '恢复未读'}
          </Button>
        </div>

        <ul>
          {ITEMS.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 first:border-t-0"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {hasUnread && <Dot label={item.dotLabel} />}
                  <p className="truncate text-sm font-medium text-fg">{item.title}</p>
                </div>
                <p className="mt-0.5 text-xs text-fg-muted">{item.detail}</p>
              </div>
              {hasUnread && <span className="shrink-0 text-xs text-fg-muted">未读</span>}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-fg-subtle">
        未读状态同时使用圆点、文字与屏幕阅读器标签，不只依赖颜色。
      </p>
    </div>
  )
}
