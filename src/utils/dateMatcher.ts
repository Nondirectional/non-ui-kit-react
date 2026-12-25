/*
 * 统一日期 Matcher（react-day-picker Matcher 的字符串版）：
 * disabledDates / hiddenDates / 自定义 modifiers 共用同一套匹配语义。
 * 日期一律 'yyyy-MM-dd' 字符串，按字典序比较（同形状串的字典序即时间序）。
 */
import { dayOfWeekInput } from './date'

export interface DateMatcherObject {
  /** 早于该日（排他） */
  before?: string
  /** 晚于该日（排他） */
  after?: string
  /** 区间起点（含） */
  from?: string
  /** 区间终点（含） */
  to?: string
  /** 命中这些星期几（JS getDay 编号：0=周日…6=周六） */
  dayOfWeek?: number[]
}

export type DateMatcher =
  | boolean
  | string
  | string[]
  | DateMatcherObject
  | ((date: string) => boolean)

/** date 是否命中 matcher；未传 matcher 返回 false。对象字段为 AND 语义 */
export function matchesDate(date: string, matcher?: DateMatcher): boolean {
  if (matcher === undefined) return false
  if (typeof matcher === 'boolean') return matcher
  if (typeof matcher === 'string') return date === matcher
  if (typeof matcher === 'function') return matcher(date)
  if (Array.isArray(matcher)) return matcher.includes(date)

  if (matcher.before !== undefined && !(date < matcher.before)) return false
  if (matcher.after !== undefined && !(date > matcher.after)) return false
  if (matcher.from !== undefined && !(date >= matcher.from)) return false
  if (matcher.to !== undefined && !(date <= matcher.to)) return false
  if (matcher.dayOfWeek !== undefined && !matcher.dayOfWeek.includes(dayOfWeekInput(date))) {
    return false
  }
  return true
}
