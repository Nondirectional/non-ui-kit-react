import { describe, expect, it } from 'vitest'
import { matchesDate } from './dateMatcher'

describe('matchesDate', () => {
  it('未传 matcher 返回 false', () => {
    expect(matchesDate('2026-08-19', undefined)).toBe(false)
  })

  it('boolean 原样返回', () => {
    expect(matchesDate('2026-08-19', true)).toBe(true)
    expect(matchesDate('2026-08-19', false)).toBe(false)
  })

  it('string 精确匹配单日', () => {
    expect(matchesDate('2026-08-19', '2026-08-19')).toBe(true)
    expect(matchesDate('2026-08-19', '2026-08-20')).toBe(false)
  })

  it('string[] 命中任一天', () => {
    const matcher = ['2026-08-19', '2026-09-01']
    expect(matchesDate('2026-08-19', matcher)).toBe(true)
    expect(matchesDate('2026-09-01', matcher)).toBe(true)
    expect(matchesDate('2026-08-20', matcher)).toBe(false)
  })

  it('函数回调接收日期串', () => {
    expect(matchesDate('2026-08-19', (d) => d.endsWith('-19'))).toBe(true)
    expect(matchesDate('2026-08-20', (d) => d.endsWith('-19'))).toBe(false)
  })

  it('before / after 为排他边界', () => {
    expect(matchesDate('2026-08-18', { before: '2026-08-19' })).toBe(true)
    expect(matchesDate('2026-08-19', { before: '2026-08-19' })).toBe(false)
    expect(matchesDate('2026-08-20', { after: '2026-08-19' })).toBe(true)
    expect(matchesDate('2026-08-19', { after: '2026-08-19' })).toBe(false)
  })

  it('from / to 含边界', () => {
    const matcher = { from: '2026-08-10', to: '2026-08-20' }
    expect(matchesDate('2026-08-09', matcher)).toBe(false)
    expect(matchesDate('2026-08-10', matcher)).toBe(true)
    expect(matchesDate('2026-08-20', matcher)).toBe(true)
    expect(matchesDate('2026-08-21', matcher)).toBe(false)
  })

  it('dayOfWeek 采用 JS getDay 编号（0=周日…6=周六）', () => {
    expect(matchesDate('2026-08-22', { dayOfWeek: [0, 6] })).toBe(true) // 周六
    expect(matchesDate('2026-08-16', { dayOfWeek: [0, 6] })).toBe(true) // 周日
    expect(matchesDate('2026-08-19', { dayOfWeek: [0, 6] })).toBe(false) // 周三
  })

  it('对象字段为 AND 语义', () => {
    const matcher = { from: '2026-08-01', to: '2026-08-31', dayOfWeek: [6] }
    expect(matchesDate('2026-08-22', matcher)).toBe(true) // 8 月周六
    expect(matchesDate('2026-08-23', matcher)).toBe(false) // 8 月周日
    expect(matchesDate('2026-09-05', matcher)).toBe(false) // 9 月周六超出区间
  })
})
