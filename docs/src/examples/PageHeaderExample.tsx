import { useState } from 'react'
import { Button, PageHeader } from '@non/ui'

export default function PageHeaderExample() {
  const [open, setOpen] = useState(true)

  return (
    <div className="w-full rounded-md border border-border bg-bg p-4">
      <PageHeader
        title="梧桐店"
        description={open ? '营业中 · 今日 08:00–20:00' : '已暂停营业 · 顾客暂时无法下单'}
        actions={
          <Button
            type="button"
            size="sm"
            variant={open ? 'secondary' : 'primary'}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? '暂停营业' : '恢复营业'}
          </Button>
        }
      />
      <p
        className="mt-4 border-t border-border pt-3 text-xs text-fg-muted"
        role="status"
        aria-live="polite"
      >
        {open ? '今日已完成 86 笔订单' : '暂停期间仍可查看历史订单'}
      </p>
    </div>
  )
}
