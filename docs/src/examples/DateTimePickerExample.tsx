import { useState } from 'react'
import { DateTimePicker, addDaysInput, parseDateTimeInput, todayInput } from '@non/ui'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function describeDateTime(value: string) {
  const parsed = parseDateTimeInput(value)
  if (!parsed) return '尚未选择预约时间'
  const [year, month, day] = parsed.date.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()]
  return `${year}年${month}月${day}日 ${weekday} ${parsed.time}`
}

export default function DateTimePickerExample() {
  const [pickupAt, setPickupAt] = useState(
    () => `${addDaysInput(todayInput(), 1)}T14:30`,
  )

  return (
    <div className="w-full space-y-4">
      <div>
        <label
          htmlFor="example-pickup-at"
          className="mb-1.5 block text-xs font-medium text-fg-muted"
        >
          预约取货时间
        </label>
        <DateTimePicker
          id="example-pickup-at"
          value={pickupAt}
          onChange={setPickupAt}
          placeholder="选择日期和时间"
        />
        <p className="mt-1.5 text-xs text-fg-muted">
          选择日期后，输入小时和分钟，按 Enter 或移出输入框生效。
        </p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">当前预约</p>
        <p className="mt-1 text-sm font-semibold text-fg" role="status" aria-live="polite">
          {describeDateTime(pickupAt)}
        </p>
        <p className="mt-1 wrap-anywhere font-mono text-xs text-fg-subtle">
          {pickupAt || '未选择'}
        </p>
      </div>
    </div>
  )
}
