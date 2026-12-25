/*
 * 日期选择状态机纯函数：DatePicker / CalendarPanel 的 range 与 multiple 模式共用。
 * 全部按 'yyyy-MM-dd' 字符串处理（与 utils/date 同一本地时区字符串契约），零日期库依赖。
 */

/** 日期区间；'' 表示未选（from 未选时 to 也为空） */
export interface DateRange {
  from: string
  to: string
}

/** 空区间常量（冻结对象，避免调用方/组件共享可变引用） */
export const EMPTY_RANGE: DateRange = Object.freeze({ from: '', to: '' })

/** 某日在区间中的位置 */
export type RangePosition = 'start' | 'end' | 'middle' | 'single'

/**
 * 区间点击状态机（react-day-picker addToRange 的字符串版）：
 * - 无 from：以 day 作为起点，to 留空
 * - 只有 from：按先后顺序补全区间（倒序点击自动归一化）
 * - 已完整（含 from===to）：重新以 day 作为起点
 */
export function addToRange(range: DateRange, day: string): DateRange {
  if (!range.from) return { from: day, to: '' }
  if (!range.to) {
    return day < range.from ? { from: day, to: range.from } : { from: range.from, to: day }
  }
  return { from: day, to: '' }
}

/** day 是否落在区间内（含端点；只有 from 时仅 from 当日算选中） */
export function isInRange(range: DateRange, day: string): boolean {
  if (!range.from) return false
  if (!range.to) return day === range.from
  return day >= range.from && day <= range.to
}

/** day 在区间中的位置；未选中返回 null */
export function getRangePosition(range: DateRange, day: string): RangePosition | null {
  if (!isInRange(range, day)) return null
  if (range.from === range.to) return 'single'
  if (day === range.from) return 'start'
  if (day === range.to) return 'end'
  return 'middle'
}

/** multiple 模式切换：存在则移除、不存在则追加，返回升序新数组（不修改入参） */
export function toggleDate(values: string[], day: string): string[] {
  const next = values.includes(day) ? values.filter((v) => v !== day) : [...values, day]
  return next.sort()
}
