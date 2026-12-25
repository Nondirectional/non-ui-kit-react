import { useState } from 'react'
import {
  addDaysInput,
  Badge,
  Button,
  CalendarPanel,
  DatePicker,
  todayInput,
} from '@non/ui'
import type { DateRange } from '@non/ui'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function formatDateLabel(value: string, emptyLabel: string) {
  if (!value) return emptyLabel
  const [year, month, day] = value.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()]
  return `${year}年${month}月${day}日 · ${weekday}`
}

export default function DatePickerExample() {
  const [roastDate, setRoastDate] = useState(() => todayInput())
  const [reservationDate, setReservationDate] = useState(() => addDaysInput(todayInput(), 30))
  const [range, setRange] = useState<DateRange>({ from: '', to: '' })
  const [dates, setDates] = useState<string[]>([])
  const [bookingDate, setBookingDate] = useState('')
  const [showCalendarPanel, setShowCalendarPanel] = useState(false)
  const today = todayInput()
  const bookedDays = [addDaysInput(today, 2), addDaysInput(today, 5)]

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
            不能选择未来日期，打开后可用方向键、PageUp/PageDown、Home/End 移动，Esc 关闭。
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
          <p className="mt-1 text-sm text-fg-muted">
            {formatDateLabel(roastDate, '尚未选择烘焙日期')}
          </p>
        </div>
      </div>

      <section
        aria-labelledby="example-selection-modes-heading"
        className="border-t border-border pt-4"
      >
        <h3 id="example-selection-modes-heading" className="text-sm font-medium text-fg">
          范围与多选
        </h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="example-range"
              className="mb-1.5 block text-xs font-medium text-fg-muted"
            >
              日期范围（点两次完成区间）
            </label>
            <DatePicker
              id="example-range"
              mode="range"
              value={range}
              onChange={setRange}
            />
            <p className="mt-1.5 font-mono text-xs text-fg-muted">
              {range.from ? `${range.from} ~ ${range.to || '…'}` : '未选择区间'}
            </p>
          </div>
          <div>
            <label
              htmlFor="example-multiple"
              className="mb-1.5 block text-xs font-medium text-fg-muted"
            >
              多个日期（可反复切换，点外部关闭）
            </label>
            <DatePicker
              id="example-multiple"
              mode="multiple"
              value={dates}
              onChange={setDates}
            />
            <p className="mt-1.5 font-mono text-xs text-fg-muted">
              {dates.length > 0 ? dates.join('、') : '未选择日期'}
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="example-matcher-heading"
        className="border-t border-border pt-4"
      >
        <h3 id="example-matcher-heading" className="text-sm font-medium text-fg">
          禁用周末、已占用标记与下拉跳转
        </h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="example-booking"
              className="mb-1.5 block text-xs font-medium text-fg-muted"
            >
              预约日期（周末与已占用日不可选）
            </label>
            <DatePicker
              id="example-booking"
              value={bookingDate}
              onChange={setBookingDate}
              captionLayout="dropdown"
              disabledDates={{ dayOfWeek: [0, 6] }}
              modifiers={{ booked: bookedDays }}
              renderDay={(day) => (
                <span className="relative">
                  {day.d}
                  {day.modifiers.includes('booked') && (
                    <span
                      aria-hidden
                      className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-fg-muted"
                    />
                  )}
                </span>
              )}
              footer={bookingDate ? `已选 ${bookingDate}` : '周末不可预约，圆点表示已占用'}
            />
          </div>
          <div className="rounded-md border border-border bg-bg p-3">
            <p className="text-xs font-medium text-fg-muted">已选预约日</p>
            <p className="mt-1 font-mono text-sm font-semibold text-fg">
              {bookingDate || '未选择'}
            </p>
            <p className="mt-1 text-xs text-fg-muted">
              月份/年份可用标题处的下拉快速跳转，打开弹层后焦点落在选中日或今天。
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="example-calendar-panel-heading"
        className="border-t border-border pt-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              id="example-calendar-panel-heading"
              className="text-sm font-medium text-fg"
            >
              独立 CalendarPanel
            </h3>
            <p className="mt-1 text-xs leading-5 text-fg-muted">
              可直接嵌入排期区域，并独立保存预约日期。
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            aria-expanded={showCalendarPanel}
            aria-controls="example-inline-calendar"
            onClick={() => setShowCalendarPanel((open) => !open)}
          >
            {showCalendarPanel ? '收起日历' : '展开日历'}
          </Button>
        </div>

        {showCalendarPanel && (
          <div
            id="example-inline-calendar"
            className="mt-4 grid gap-3 sm:grid-cols-[16rem_minmax(0,1fr)] sm:items-start"
          >
            <div className="flex min-w-0 overflow-x-auto">
              <CalendarPanel
                value={reservationDate}
                onPick={setReservationDate}
                onClear={() => setReservationDate('')}
              />
            </div>
            <div className="min-w-0 rounded-md border border-border bg-bg p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-fg-muted">内嵌日历选中值</p>
                <Badge variant={reservationDate ? 'accent' : 'neutral'}>
                  {reservationDate ? '已安排' : '未选择'}
                </Badge>
              </div>
              <p className="mt-2 font-mono text-base font-semibold text-fg">
                {reservationDate || '未选择'}
              </p>
              <p className="mt-1 text-sm text-fg-muted">
                {formatDateLabel(reservationDate, '尚未选择预约日期')}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
