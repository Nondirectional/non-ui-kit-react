import { useState } from 'react'
import { SegmentedControl, SegmentedControlItem } from '@non/ui'

const RANGE_SUMMARIES: Record<string, string> = {
  today: '今日已售 128 杯',
  week: '本周已售 742 杯',
  month: '本月已售 2,864 杯',
}

export default function SegmentedControlExample() {
  const [range, setRange] = useState('week')

  return (
    <div className="w-full space-y-4">
      <SegmentedControl
        aria-label="销售统计周期"
        value={range}
        onValueChange={setRange}
      >
        <SegmentedControlItem value="today">今日</SegmentedControlItem>
        <SegmentedControlItem value="week">本周</SegmentedControlItem>
        <SegmentedControlItem value="month">本月</SegmentedControlItem>
      </SegmentedControl>

      <div className="rounded-md border border-border bg-bg p-3">
        <p className="text-xs text-fg-muted">销量概览</p>
        <p className="mt-1 text-sm font-medium text-fg" role="status" aria-live="polite">
          {RANGE_SUMMARIES[range]}
        </p>
      </div>
    </div>
  )
}
