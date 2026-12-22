import { useState } from 'react'
import { Disclosure } from '@non/ui'

export default function DisclosureExample() {
  const [open, setOpen] = useState(true)

  return (
    <div className="w-full space-y-3">
      <Disclosure
        variant="card"
        summary="订单备注"
        actions={<span className="text-xs text-fg-muted">2 项</span>}
        open={open}
        onOpenChange={setOpen}
      >
        <ul className="space-y-1 text-xs text-fg-muted">
          <li>少冰</li>
          <li>燕麦奶替换</li>
        </ul>
      </Disclosure>

      <Disclosure summary="配送说明">
        <p className="text-xs text-fg-muted">预计 15 分钟内送达，请在取餐台领取。</p>
      </Disclosure>

      <p className="text-xs text-fg-muted" role="status" aria-live="polite">
        订单备注：{open ? '已展开' : '已收起'}
      </p>
    </div>
  )
}
