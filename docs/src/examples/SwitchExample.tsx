import { useState } from 'react'
import { Switch } from '@non/ui'

export default function SwitchExample() {
  const [orderAlerts, setOrderAlerts] = useState(true)
  const [stockAlerts, setStockAlerts] = useState(false)
  const enabledAlerts = [
    orderAlerts ? '新订单提醒' : null,
    stockAlerts ? '低库存提醒' : null,
  ].filter((label): label is string => label !== null)

  return (
    <div className="w-full space-y-4">
      <div className="divide-y divide-border rounded-md border border-border bg-bg">
        <div className="flex items-start justify-between gap-4 p-4">
          <div className="min-w-0">
            <label
              htmlFor="example-order-alerts"
              className="block text-sm font-medium text-fg"
            >
              新订单提醒
            </label>
            <p id="example-order-alerts-hint" className="mt-1 text-xs text-fg-muted">
              有新订单时立即通知当班店员。
            </p>
          </div>
          <Switch
            id="example-order-alerts"
            checked={orderAlerts}
            onCheckedChange={setOrderAlerts}
            aria-describedby="example-order-alerts-hint"
          />
        </div>

        <div className="flex items-start justify-between gap-4 p-4">
          <div className="min-w-0">
            <label
              htmlFor="example-stock-alerts"
              className="block text-sm font-medium text-fg"
            >
              低库存提醒
            </label>
            <p id="example-stock-alerts-hint" className="mt-1 text-xs text-fg-muted">
              原料低于安全库存时提醒店长补货。
            </p>
          </div>
          <Switch
            id="example-stock-alerts"
            checked={stockAlerts}
            onCheckedChange={setStockAlerts}
            aria-describedby="example-stock-alerts-hint"
          />
        </div>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">即时生效</p>
        <p className="mt-1 text-sm text-fg" role="status" aria-live="polite">
          {enabledAlerts.length > 0
            ? `已开启：${enabledAlerts.join('、')}`
            : '所有提醒均已关闭'}
        </p>
        <p className="mt-1 text-xs text-fg-subtle">切换后立即保存，也可用空格键操作。</p>
      </div>
    </div>
  )
}
