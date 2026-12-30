import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { IconCalendar, IconChevronLeft, IconChevronRight } from '../../icons'
import {
  addDaysInput,
  addMonthsInput,
  addYearsInput,
  buildMonthMatrix,
  endOfWeekInput,
  parseDateInput,
  startOfWeekInput,
  toDateInput,
  todayInput,
} from '../../utils/date'
import { matchesDate } from '../../utils/dateMatcher'
import type { DateMatcher } from '../../utils/dateMatcher'
import {
  EMPTY_RANGE,
  addToRange,
  getRangePosition,
  isInRange,
  toggleDate,
} from '../../utils/dateSelection'
import type { DateRange, RangePosition } from '../../utils/dateSelection'
import { cn } from '../../cn'

/** 展示月（1 基月份） */
export interface YearMonth {
  y: number
  /** 1 基月份（1~12） */
  m: number
}

/** renderDay / 修饰器回调拿到的单日信息 */
export interface CalendarDayInfo {
  /** 'yyyy-MM-dd' */
  iso: string
  y: number
  m: number
  d: number
  selected: boolean
  today: boolean
  disabled: boolean
  /** 是否前后月补位日（仅 showOutsideDays 时渲染按钮） */
  outside: boolean
  /** range 模式下的位置；其它模式为 null */
  rangePosition: RangePosition | null
  /** 命中的自定义 modifiers 名称（按声明顺序） */
  modifiers: string[]
}

type WeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6

interface CalendarPanelCommonProps {
  /** 提供「清除」按钮并回调；不传则不显示 */
  onClear?: () => void
  /** 显示「今天」快捷按钮（默认 true），点击按当前模式选今天 */
  showToday?: boolean
  /** 弹层打开时的初始展示月（兼容别名，优先用 defaultMonth） */
  initialMonth?: YearMonth
  /** 非受控初始展示月；缺省取选中值所在月，无值则当月 */
  defaultMonth?: YearMonth
  /** 受控展示月 */
  month?: YearMonth
  /** 展示月变化回调（翻月/下拉跳转/键盘跨月） */
  onMonthChange?: (month: YearMonth) => void
  /** 可选最大日期 'yyyy-MM-dd'，之后禁选 */
  max?: string
  /** 可选最小日期 'yyyy-MM-dd'，之前禁选 */
  min?: string
  /** 额外禁用日期 matcher（与 min/max 叠加） */
  disabledDates?: DateMatcher
  /** 隐藏日期 matcher（不渲染按钮、不可聚焦） */
  hiddenDates?: DateMatcher
  /** 自定义修饰器：名称 → matcher，命中输出 data-modifiers */
  modifiers?: Record<string, DateMatcher>
  /** 自定义日期按钮内容（替换日期数字，按钮 aria-label 与交互保留） */
  renderDay?: (day: CalendarDayInfo) => ReactNode
  /** 底部状态区内容（role=status aria-live=polite） */
  footer?: ReactNode
  /** 注入本地今天 'yyyy-MM-dd'（缺省取系统时间，便于测试/确定性渲染） */
  today?: string
  /** 挂载时聚焦日期格（默认 false；弹层内默认 true） */
  autoFocus?: boolean
  /** 标题形态：'label'（默认，保持现状）或 'dropdown'（月份/年份下拉快速跳转） */
  captionLayout?: 'label' | 'dropdown'
  /** 可导航的最早展示月（含） */
  startMonth?: YearMonth
  /** 可导航的最晚展示月（含） */
  endMonth?: YearMonth
  /** 每周起始日（JS getDay 编号 0=周日…6=周六，默认 1=周一） */
  weekStartsOn?: WeekStartsOn
  /** 是否渲染前后月补位日按钮（默认 false，补位渲染为空位） */
  showOutsideDays?: boolean
}

export type CalendarPanelProps = CalendarPanelCommonProps &
  (
    | { mode?: 'single'; value: string; onPick: (v: string) => void }
    | { mode: 'range'; value: DateRange; onPick: (v: DateRange) => void }
    | { mode: 'multiple'; value: string[]; onPick: (v: string[]) => void }
  )

/** 触发器视觉：与 Input / Select 同款类串（单一来源约定见 component-guidelines） */
export const PICKER_TRIGGER_CLASS =
  'w-full cursor-pointer rounded-md border border-border-strong bg-surface px-3 py-2 text-left text-sm text-fg transition-colors focus:border-accent focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed'

const NAV_BTN_CLASS =
  'rounded-sm p-1 text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-fg-muted'

const PANEL_BTN_CLASS =
  'rounded-sm px-2 py-1 text-xs text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg'

const CAPTION_SELECT_CLASS =
  'rounded-sm border border-border-strong bg-surface px-1 py-0.5 font-mono text-xs text-fg focus:border-accent focus:outline-none'

/** 周一起始的表头（getDay 周日=6）；月/周日历视图（schedule）复用同一惯例 */
export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']

function toYearMonth(iso: string): YearMonth | null {
  const parsed = parseDateInput(iso)
  return parsed ? { y: parsed.y, m: parsed.m } : null
}

function cmpMonth(a: YearMonth, b: YearMonth): number {
  return a.y !== b.y ? a.y - b.y : a.m - b.m
}

function clampMonth(month: YearMonth, start?: YearMonth, end?: YearMonth): YearMonth {
  if (start && cmpMonth(month, start) < 0) return start
  if (end && cmpMonth(month, end) > 0) return end
  return month
}

function currentYearMonth(today: string): YearMonth {
  return toYearMonth(today) ?? { y: new Date().getFullYear(), m: new Date().getMonth() + 1 }
}

function getSelectedAnchor(props: CalendarPanelProps): string {
  if (props.mode === 'range') return props.value.from
  if (props.mode === 'multiple') return props.value[0] ?? ''
  return props.value
}

function isDaySelected(props: CalendarPanelProps, iso: string): boolean {
  if (props.mode === 'range') return isInRange(props.value, iso)
  if (props.mode === 'multiple') return props.value.includes(iso)
  return props.value === iso
}

function getDayRangePosition(props: CalendarPanelProps, iso: string): RangePosition | null {
  return props.mode === 'range' ? getRangePosition(props.value, iso) : null
}

function pickDate(props: CalendarPanelProps, day: string): string {
  if (props.mode === 'range') {
    const next = addToRange(props.value, day)
    props.onPick(next)
    return next.from
  }
  if (props.mode === 'multiple') {
    const next = toggleDate(props.value, day)
    props.onPick(next)
    return next[0] ?? ''
  }
  props.onPick(day)
  return day
}

/**
 * 月历面板本体（上/下月导航 + 今日描边 + 选中实心 + 底部快捷行）。
 * DatePicker / DateTimePicker 的弹层共用；不自带弹层开关语义。
 * P0：table[role=grid] 语义、roving tabindex 键盘导航、data-* 属性、受控月份。
 * P1：single/range/multiple 选择模式、Matcher 禁用/隐藏/修饰器、renderDay/footer。
 */
export function CalendarPanel(props: CalendarPanelProps) {
  const {
    onClear,
    showToday = true,
    initialMonth,
    defaultMonth,
    month,
    onMonthChange,
    max,
    min,
    disabledDates,
    hiddenDates,
    modifiers,
    renderDay,
    footer,
    today,
    autoFocus = false,
    captionLayout = 'label',
    startMonth,
    endMonth,
    weekStartsOn = 1,
    showOutsideDays = false,
  } = props
  const mode = props.mode ?? 'single'
  const todayIso = today ?? todayInput()
  const anchorIso = getSelectedAnchor(props)

  const [uncontrolledView, setUncontrolledView] = useState<YearMonth>(() =>
    clampMonth(
      defaultMonth ?? initialMonth ?? toYearMonth(anchorIso) ?? currentYearMonth(todayIso),
      startMonth,
      endMonth,
    ),
  )
  const view = clampMonth(month ?? uncontrolledView, startMonth, endMonth)

  const [focusedIso, setFocusedIso] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const pendingFocusRef = useRef<string | null>(null)
  /** 最近一次面板自身点选预期的选中锚点（用于区分内部点选与外部 value 变化） */
  const internalPickAnchorRef = useRef<string | null>(null)

  // 非受控面板跟随外部 value 变化到对应月份（受边界钳制）；面板自身点选导致的 value 变化不抢视图
  const prevAnchorRef = useRef(anchorIso)
  useEffect(() => {
    if (prevAnchorRef.current === anchorIso) return
    prevAnchorRef.current = anchorIso
    if (month !== undefined) {
      internalPickAnchorRef.current = null
      return
    }
    if (internalPickAnchorRef.current === anchorIso) {
      internalPickAnchorRef.current = null
      return
    }
    internalPickAnchorRef.current = null
    const target = toYearMonth(anchorIso)
    if (!target) return
    const clamped = clampMonth(target, startMonth, endMonth)
    setUncontrolledView((prev) =>
      prev.y === clamped.y && prev.m === clamped.m ? prev : clamped,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    anchorIso,
    month,
    startMonth?.y,
    startMonth?.m,
    endMonth?.y,
    endMonth?.m,
  ])

  // 内部点选未引发 value 变化时清理预期锚点，避免残留吞掉后续外部跟随
  useEffect(() => {
    if (
      internalPickAnchorRef.current !== null &&
      internalPickAnchorRef.current !== anchorIso
    ) {
      internalPickAnchorRef.current = null
    }
  })

  const goToMonth = (next: YearMonth) => {
    const clamped = clampMonth(next, startMonth, endMonth)
    if (clamped.y === view.y && clamped.m === view.m) return
    if (month === undefined) setUncontrolledView(clamped)
    onMonthChange?.(clamped)
  }

  const goPrev = () =>
    goToMonth(view.m === 1 ? { y: view.y - 1, m: 12 } : { y: view.y, m: view.m - 1 })
  const goNext = () =>
    goToMonth(view.m === 12 ? { y: view.y + 1, m: 1 } : { y: view.y, m: view.m + 1 })

  const atStart = startMonth != null && cmpMonth(view, startMonth) <= 0
  const atEnd = endMonth != null && cmpMonth(view, endMonth) >= 0

  const isDateDisabled = (iso: string): boolean => {
    if (min != null && iso < min) return true
    if (max != null && iso > max) return true
    if (startMonth || endMonth) {
      const m = toYearMonth(iso)
      if (!m) return true
      if (startMonth && cmpMonth(m, startMonth) < 0) return true
      if (endMonth && cmpMonth(m, endMonth) > 0) return true
    }
    return matchesDate(iso, disabledDates)
  }

  const isDateHidden = (iso: string): boolean => matchesDate(iso, hiddenDates)

  const weeks = buildMonthMatrix(view.y, view.m, weekStartsOn)
  const weekdayLabels = Array.from(
    { length: 7 },
    (_, i) => WEEKDAY_LABELS[(((weekStartsOn + i) % 7) + 6) % 7],
  )

  const inViewFocusable = (iso: string | null | undefined): string | null => {
    if (!iso) return null
    const parsed = parseDateInput(iso)
    if (!parsed || parsed.y !== view.y || parsed.m !== view.m) return null
    if (isDateDisabled(iso) || isDateHidden(iso)) return null
    return iso
  }

  const firstFocusableInView = (): string | null => {
    for (const week of weeks) {
      for (const cell of week) {
        if (!cell.inMonth) continue
        const iso = toDateInput(cell.y, cell.m, cell.d)
        if (!isDateDisabled(iso) && !isDateHidden(iso)) return iso
      }
    }
    return null
  }

  // roving tabindex：当前聚焦 > 选中锚点 > 今天 > 当月首个可选日（均须在当前视图且可选）
  const rovingIso =
    inViewFocusable(focusedIso) ??
    inViewFocusable(anchorIso) ??
    inViewFocusable(todayIso) ??
    firstFocusableInView()

  const focusDay = (iso: string) => {
    rootRef.current?.querySelector<HTMLButtonElement>(`[data-day="${iso}"]`)?.focus()
  }

  // 弹层打开自动聚焦日期格（onOpenAutoFocus 已 preventDefault，由面板落焦）；
  // 全部日期不可聚焦时回退到首个可用控件（导航按钮/下拉）
  useEffect(() => {
    if (!autoFocus) return
    const root = rootRef.current
    if (!root) return
    const target =
      root.querySelector<HTMLElement>('[data-day][tabindex="0"]') ??
      root.querySelector<HTMLElement>('button:not(:disabled), select:not(:disabled)')
    target?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 跨月移动焦点后，等新视图渲染完成再聚焦目标按钮
  useEffect(() => {
    const target = pendingFocusRef.current
    if (!target) return
    pendingFocusRef.current = null
    focusDay(target)
  })

  const withinBounds = (iso: string): boolean => {
    const m = toYearMonth(iso)
    if (!m) return false
    if (startMonth && cmpMonth(m, startMonth) < 0) return false
    if (endMonth && cmpMonth(m, endMonth) > 0) return false
    return true
  }

  const findFocusable = (
    start: string,
    move: (start: string, times: number) => string,
  ): string | null => {
    for (let times = 1; times <= 3660; times++) {
      const candidate = move(start, times)
      if (candidate === start) return null
      if (!withinBounds(candidate)) return null
      if (!isDateDisabled(candidate) && !isDateHidden(candidate)) return candidate
    }
    return null
  }

  const findWeekEdge = (start: string, edge: 'start' | 'end'): string | null => {
    const candidateStart = edge === 'start' ? startOfWeekInput(start, weekStartsOn) : endOfWeekInput(start, weekStartsOn)
    const step = edge === 'start' ? 1 : -1
    let candidate = candidateStart
    for (let i = 0; i < 7; i++) {
      if (withinBounds(candidate) && !isDateDisabled(candidate) && !isDateHidden(candidate)) {
        return candidate
      }
      candidate = addDaysInput(candidate, step)
    }
    return null
  }

  const moveFocus = (next: string | null) => {
    if (!next) return
    setFocusedIso(next)
    const nextMonth = toYearMonth(next)
    if (!nextMonth) return
    if (nextMonth.y !== view.y || nextMonth.m !== view.m) {
      pendingFocusRef.current = next
      goToMonth(nextMonth)
    } else {
      focusDay(next)
    }
  }

  const onGridKeyDown = (e: KeyboardEvent<HTMLTableElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const target = e.target as HTMLElement | null
    const dayBtn = target?.closest?.('button[data-day]') as HTMLButtonElement | null
    const current = dayBtn?.dataset.day ?? focusedIso ?? rovingIso
    if (!current) return
    const shift = e.shiftKey
    let next: string | null = null
    switch (e.key) {
      case 'ArrowLeft':
        next = shift
          ? findFocusable(current, (d, k) => addMonthsInput(d, -k))
          : findFocusable(current, (d, k) => addDaysInput(d, -k))
        break
      case 'ArrowRight':
        next = shift
          ? findFocusable(current, (d, k) => addMonthsInput(d, k))
          : findFocusable(current, (d, k) => addDaysInput(d, k))
        break
      case 'ArrowUp':
        next = shift
          ? findFocusable(current, (d, k) => addYearsInput(d, -k))
          : findFocusable(current, (d, k) => addDaysInput(d, -7 * k))
        break
      case 'ArrowDown':
        next = shift
          ? findFocusable(current, (d, k) => addYearsInput(d, k))
          : findFocusable(current, (d, k) => addDaysInput(d, 7 * k))
        break
      case 'PageUp':
        next = shift
          ? findFocusable(current, (d, k) => addYearsInput(d, -k))
          : findFocusable(current, (d, k) => addMonthsInput(d, -k))
        break
      case 'PageDown':
        next = shift
          ? findFocusable(current, (d, k) => addYearsInput(d, k))
          : findFocusable(current, (d, k) => addMonthsInput(d, k))
        break
      case 'Home':
        next = findWeekEdge(current, 'start')
        break
      case 'End':
        next = findWeekEdge(current, 'end')
        break
      default:
        return
    }
    e.preventDefault()
    moveFocus(next)
  }

  const pick = (iso: string) => {
    internalPickAnchorRef.current = pickDate(props, iso)
    const parsed = parseDateInput(iso)
    if (parsed && (parsed.y !== view.y || parsed.m !== view.m)) {
      goToMonth({ y: parsed.y, m: parsed.m })
    }
  }

  const todayDisabled = isDateDisabled(todayIso) || isDateHidden(todayIso)

  // 下拉跳转年份范围：仅由导航边界决定，否则视图年 ±50（min/max 只禁用日期，不限制跳转）
  const rawStartYear = startMonth?.y ?? view.y - 50
  const rawEndYear = endMonth?.y ?? view.y + 50
  const startYear = Math.min(rawStartYear, view.y)
  const endYear = Math.max(rawEndYear, view.y)
  const yearOptions: number[] = []
  for (let y = startYear; y <= endYear; y++) yearOptions.push(y)

  const monthDisabled = (m: number): boolean => {
    if (startMonth && (view.y < startMonth.y || (view.y === startMonth.y && m < startMonth.m))) {
      return true
    }
    if (endMonth && (view.y > endMonth.y || (view.y === endMonth.y && m > endMonth.m))) {
      return true
    }
    return false
  }

  return (
    <div className="w-64" ref={rootRef}>
      <div className="flex items-center justify-between px-1 pb-1">
        {captionLayout === 'dropdown' ? (
          <div className="flex items-center gap-1">
            <select
              aria-label="年份"
              value={view.y}
              onChange={(e) => goToMonth({ y: Number(e.target.value), m: view.m })}
              className={CAPTION_SELECT_CLASS}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}年
                </option>
              ))}
            </select>
            <select
              aria-label="月份"
              value={view.m}
              onChange={(e) => goToMonth({ y: view.y, m: Number(e.target.value) })}
              className={CAPTION_SELECT_CLASS}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m} disabled={monthDisabled(m)}>
                  {m}月
                </option>
              ))}
            </select>
            <span className="sr-only" role="status" aria-live="polite">
              {view.y}年{view.m}月
            </span>
          </div>
        ) : (
          <span
            className="font-mono text-sm font-medium text-fg"
            role="status"
            aria-live="polite"
          >
            {view.y}年{view.m}月
          </span>
        )}
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="上个月"
            onClick={goPrev}
            disabled={atStart}
            className={NAV_BTN_CLASS}
          >
            <IconChevronLeft />
          </button>
          <button
            type="button"
            aria-label="下个月"
            onClick={goNext}
            disabled={atEnd}
            className={NAV_BTN_CLASS}
          >
            <IconChevronRight />
          </button>
        </div>
      </div>

      <table
        role="grid"
        aria-label={`${view.y}年${view.m}月`}
        aria-multiselectable={mode === 'range' || mode === 'multiple' ? true : undefined}
        onKeyDown={onGridKeyDown}
        className="w-full border-collapse"
      >
        <thead>
          <tr>
            {weekdayLabels.map((label) => (
              <th
                key={label}
                scope="col"
                abbr={`周${label}`}
                className="h-7 text-center align-middle text-xs font-normal text-fg-muted"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={`${week[0].y}-${week[0].m}-${week[0].d}`}>
              {week.map((cell) => {
                const iso = toDateInput(cell.y, cell.m, cell.d)
                if ((!cell.inMonth && !showOutsideDays) || isDateHidden(iso)) {
                  return <td key={iso} role="gridcell" aria-hidden className="p-0" />
                }
                const selected = isDaySelected(props, iso)
                const position = getDayRangePosition(props, iso)
                const isToday = iso === todayIso
                const disabled = isDateDisabled(iso)
                const modifierNames = Object.entries(modifiers ?? {})
                  .filter(([, matcher]) => matchesDate(iso, matcher))
                  .map(([name]) => name)
                const info: CalendarDayInfo = {
                  iso,
                  y: cell.y,
                  m: cell.m,
                  d: cell.d,
                  selected,
                  today: isToday,
                  disabled,
                  outside: !cell.inMonth,
                  rangePosition: position,
                  modifiers: modifierNames,
                }
                return (
                  <td
                    key={iso}
                    role="gridcell"
                    aria-selected={selected}
                    className="p-0 text-center"
                  >
                    <button
                      type="button"
                      data-day={iso}
                      data-selected={selected || undefined}
                      data-today={isToday || undefined}
                      data-disabled={disabled || undefined}
                      data-outside={!cell.inMonth || undefined}
                      data-range-start={
                        position === 'start' || position === 'single' || undefined
                      }
                      data-range-end={position === 'end' || position === 'single' || undefined}
                      data-range-middle={position === 'middle' || undefined}
                      data-modifiers={modifierNames.length > 0 ? modifierNames.join(' ') : undefined}
                      aria-label={`${cell.y}年${cell.m}月${cell.d}日`}
                      tabIndex={iso === rovingIso ? 0 : -1}
                      disabled={disabled}
                      onClick={() => pick(iso)}
                      onFocus={() => setFocusedIso(iso)}
                      className={cn(
                        'mx-auto flex h-8 w-8 items-center justify-center rounded-sm font-mono text-sm text-fg transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
                        !selected && isToday && 'ring-1 ring-accent text-accent',
                        !selected && !cell.inMonth && 'text-fg-subtle',
                        selected &&
                          (position === 'middle'
                            ? 'bg-accent-soft text-fg hover:bg-accent-soft'
                            : 'bg-accent text-accent-fg hover:bg-accent'),
                      )}
                    >
                      {renderDay ? renderDay(info) : cell.d}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {(onClear || showToday || footer != null) && (
        <div className="mt-2 border-t border-border pt-2">
          {(onClear || showToday) && (
            <div className="flex items-center justify-end gap-1">
              {onClear && (
                <button type="button" onClick={onClear} className={cn(PANEL_BTN_CLASS, 'mr-auto')}>
                  清除
                </button>
              )}
              {showToday && (
                <button
                  type="button"
                  onClick={() => pick(todayIso)}
                  disabled={todayDisabled}
                  className={cn(
                    PANEL_BTN_CLASS,
                    'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
                  )}
                >
                  今天
                </button>
              )}
            </div>
          )}
          {footer != null && (
            <div role="status" aria-live="polite" className="mt-1 text-xs text-fg-muted">
              {footer}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

interface DatePickerBaseProps {
  /** 默认「选择日期」；range 默认「选择日期范围」、multiple 默认「选择多个日期」 */
  placeholder?: string
  /** 触发器禁用 */
  disabled?: boolean
  /** 落在触发器上：label htmlFor 与 E2E id locator 依赖它 */
  id?: string
  /** 只追加布局类（w-* / mt-* 等），不得覆盖视觉类 */
  className?: string
  /** 面板内「清除」按钮（默认 true）；值必填的场景（如日报日期）置 false */
  clearable?: boolean
  /** 可选最大日期 'yyyy-MM-dd'：之后的日期格禁用（工时/日报不允许未来日） */
  max?: string
  /** 可选最小日期 'yyyy-MM-dd'：之前的日期格禁用（生效日等不允许过去日） */
  min?: string
  /** 无可见 label 场景的触发器可访问名 */
  'aria-label'?: string
  /** 注入本地今天 'yyyy-MM-dd' */
  today?: string
  /** 受控展示月 */
  month?: YearMonth
  /** 非受控初始展示月 */
  defaultMonth?: YearMonth
  /** 展示月变化回调 */
  onMonthChange?: (month: YearMonth) => void
  /** 可导航的最早展示月（含） */
  startMonth?: YearMonth
  /** 可导航的最晚展示月（含） */
  endMonth?: YearMonth
  /** 打开弹层时聚焦日期格（默认 true） */
  autoFocus?: boolean
  /** 标题形态：'label'（默认）或 'dropdown'（月份/年份下拉） */
  captionLayout?: 'label' | 'dropdown'
  /** 每周起始日（0=周日…6=周六，默认 1=周一） */
  weekStartsOn?: WeekStartsOn
  /** 是否渲染前后月补位日按钮（默认 false） */
  showOutsideDays?: boolean
  /** 额外禁用日期 matcher（与 min/max 叠加） */
  disabledDates?: DateMatcher
  /** 隐藏日期 matcher */
  hiddenDates?: DateMatcher
  /** 自定义修饰器：名称 → matcher，命中输出 data-modifiers */
  modifiers?: Record<string, DateMatcher>
  /** 自定义日期按钮内容 */
  renderDay?: (day: CalendarDayInfo) => ReactNode
  /** 底部状态区内容 */
  footer?: ReactNode
}

export type DatePickerProps = DatePickerBaseProps &
  (
    | { mode?: 'single'; value: string; onChange: (v: string) => void }
    | { mode: 'range'; value: DateRange; onChange: (v: DateRange) => void }
    | { mode: 'multiple'; value: string[]; onChange: (v: string[]) => void }
  )

function triggerDisplay(
  props: DatePickerProps,
): { text: string; placeholder: boolean } {
  if (props.mode === 'range') {
    const { from, to } = props.value
    if (!from) return { text: props.placeholder ?? '选择日期范围', placeholder: true }
    if (!to) return { text: `${from} ~`, placeholder: false }
    return { text: from === to ? from : `${from} ~ ${to}`, placeholder: false }
  }
  if (props.mode === 'multiple') {
    if (props.value.length === 0) {
      return { text: props.placeholder ?? '选择多个日期', placeholder: true }
    }
    return { text: props.value.join('、'), placeholder: false }
  }
  if (!props.value) return { text: props.placeholder ?? '选择日期', placeholder: true }
  return { text: props.value, placeholder: false }
}

/**
 * 全站日期选择基础组件：自建月历 + Radix Popover 弹层，替换原生
 * input[type=date]。触发器为 Input 外观按钮（id 落触发器，label htmlFor 可用）。
 * 键盘：弹层 Esc/焦点归还由 radix 处理；面板内方向键/PageUp/Down/Home/End
 * 导航日期格（roving tabindex），详细键位见 CalendarPanel。
 * 选择模式：mode='single'（默认，值 string）/ 'range'（DateRange）/ 'multiple'（string[]）。
 */
export function DatePicker(props: DatePickerProps) {
  const {
    disabled,
    id,
    className,
    clearable = true,
    max,
    min,
    'aria-label': ariaLabel,
    autoFocus = true,
  } = props
  const [open, setOpen] = useState(false)
  const display = triggerDisplay(props)

  const handleClear = () => {
    if (props.mode === 'range') props.onChange(EMPTY_RANGE)
    else if (props.mode === 'multiple') props.onChange([])
    else props.onChange('')
    setOpen(false)
  }

  const commonPanelProps = {
    max,
    min,
    today: props.today,
    month: props.month,
    defaultMonth: props.defaultMonth,
    onMonthChange: props.onMonthChange,
    startMonth: props.startMonth,
    endMonth: props.endMonth,
    autoFocus,
    captionLayout: props.captionLayout,
    weekStartsOn: props.weekStartsOn,
    showOutsideDays: props.showOutsideDays,
    disabledDates: props.disabledDates,
    hiddenDates: props.hiddenDates,
    modifiers: props.modifiers,
    renderDay: props.renderDay,
    footer: props.footer,
    onClear: clearable ? handleClear : undefined,
  }

  const renderPanel = () => {
    if (props.mode === 'range') {
      const { value, onChange } = props
      return (
        <CalendarPanel
          {...commonPanelProps}
          mode="range"
          value={value}
          onPick={(next) => {
            onChange(next)
            if (next.from && next.to) setOpen(false)
          }}
        />
      )
    }
    if (props.mode === 'multiple') {
      const { value, onChange } = props
      return (
        <CalendarPanel
          {...commonPanelProps}
          mode="multiple"
          value={value}
          onPick={(next) => onChange(next)}
        />
      )
    }
    const { value, onChange } = props
    return (
      <CalendarPanel
        {...commonPanelProps}
        mode="single"
        value={value}
        onPick={(v) => {
          onChange(v)
          setOpen(false)
        }}
      />
    )
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        aria-label={ariaLabel}
        disabled={disabled}
        className={cn(PICKER_TRIGGER_CLASS, className)}
      >
        <span className="flex items-center justify-between gap-2">
          <span className={display.placeholder ? 'text-fg-subtle' : 'font-mono'}>
            {display.text}
          </span>
          <span className="shrink-0 text-fg-muted">
            <IconCalendar />
          </span>
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-mobile-sheet
          aria-label="选择日期"
          sideOffset={4}
          align="start"
          onOpenAutoFocus={
            autoFocus
              ? (e) => {
                  e.preventDefault()
                }
              : undefined
          }
          className="z-50 rounded-md border border-border bg-surface p-3 shadow-float outline-none data-[state=open]:animate-[select-in_120ms_ease-out]"
        >
          {renderPanel()}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
