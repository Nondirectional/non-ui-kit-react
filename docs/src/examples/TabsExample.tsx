import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@non/ui'

const PERIODS = [
  { value: 'today', label: '今日', total: '128 杯', topDrink: '桂花冷萃 36 杯' },
  { value: 'week', label: '本周', total: '742 杯', topDrink: '燕麦拿铁 198 杯' },
  { value: 'month', label: '本月', total: '2,864 杯', topDrink: '桂花冷萃 612 杯' },
] as const

export default function TabsExample() {
  const [period, setPeriod] = useState('today')

  return (
    <Tabs value={period} onValueChange={setPeriod} className="w-full">
      <TabsList aria-label="销售统计周期">
        {PERIODS.map(({ value, label }) => (
          <TabsTrigger key={value} value={value}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>

      {PERIODS.map(({ value, total, topDrink }) => (
        <TabsContent
          key={value}
          value={value}
          className="mt-3 rounded-md border border-border bg-bg p-3"
        >
          <p className="text-xs text-fg-muted">累计售出</p>
          <p className="mt-1 text-xl font-semibold text-fg">{total}</p>
          <p className="mt-1 text-xs text-fg-muted">热销：{topDrink}</p>
        </TabsContent>
      ))}
    </Tabs>
  )
}
