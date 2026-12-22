import { useState } from 'react'
import { IconBoard, IconInbox, IconSliders, NavItem } from '@non/ui'

const NAV_ITEMS = [
  {
    value: 'overview',
    label: '概览',
    description: '查看今日营业概况',
    icon: <IconBoard size={16} />,
  },
  {
    value: 'orders',
    label: '订单',
    description: '处理堂食与自取订单',
    icon: <IconInbox size={16} />,
  },
  {
    value: 'settings',
    label: '设置',
    description: '调整门店与营业时间',
    icon: <IconSliders size={16} />,
  },
] as const

type NavValue = (typeof NAV_ITEMS)[number]['value']

export default function NavItemExample() {
  const [active, setActive] = useState<NavValue>('overview')
  const current = NAV_ITEMS.find((item) => item.value === active) ?? NAV_ITEMS[0]

  return (
    <div className="w-full space-y-3">
      <nav aria-label="门店工作台" className="rounded-md border border-border bg-sidebar p-1.5">
        <div className="space-y-0.5">
          {NAV_ITEMS.map(({ value, label, icon }) => (
            <NavItem
              key={value}
              active={active === value}
              icon={icon}
              onClick={() => setActive(value)}
            >
              {label}
            </NavItem>
          ))}
        </div>
      </nav>

      <div className="rounded-md border border-border bg-bg p-3">
        <p className="text-xs text-fg-muted">当前页面</p>
        <p className="mt-1 text-sm font-medium text-fg" role="status" aria-live="polite">
          {current.label} · {current.description}
        </p>
      </div>
    </div>
  )
}
