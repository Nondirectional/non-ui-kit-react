import { useState } from 'react'
import { Badge, DatePicker, todayInput } from '@non/ui'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function formatDateLabel(value: string) {
  if (!value) return '尚未选择烘焙日期'
  const [year, month, day] = value.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()]
  return `${year}年${month}月${day}日 · ${weekday}`
}

export default function DatePickerExample() {
  const [roastDate, setRoastDate] = useState(() => todayInput())
  const today = todayInput()

  return (
    <div className="w-full space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="example-roast-date"
            className="mb-1.5 block text-xs font-medium text-fg-muted"
          >
            咖啡豆烘焙日期
          </label>
          <DatePicker
            id="example-roast-date"
            value={roastDate}
            onChange={setRoastDate}
            placeholder="选择烘焙日期"
            max={today}
          />
          <p className="mt-1.5 text-xs text-fg-muted">
            不能选择未来日期，打开后也可使用“今天”或“清除”。
          </p>
        </div>

        <div className="rounded-md border border-border bg-bg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-fg-muted">当前日期值</p>
            <Badge
              variant={roastDate === today ? 'success' : 'neutral'}
            >
              {roastDate === today ? '今日烘焙' : roastDate ? '历史批次' : '未排期'}
            </Badge>
          </div>
          <p className="mt-2 font-mono text-lg font-semibold text-fg">
            {roastDate || '未选择'}
          </p>
          <p className="mt-1 text-sm text-fg-muted">{formatDateLabel(roastDate)}</p>
        </div>
      </div>
    </div>
  )
}
