import { describe, expect, it } from 'vitest'
import {
  EMPTY_RANGE,
  addToRange,
  getRangePosition,
  isInRange,
  toggleDate,
} from './dateSelection'

describe('dateSelection', () => {
  describe('addToRange', () => {
    it('空区间：首次点击记为 from，to 留空', () => {
      expect(addToRange(EMPTY_RANGE, '2026-08-19')).toEqual({ from: '2026-08-19', to: '' })
    })

    it('只有 from：后续点击补全为有序区间', () => {
      expect(addToRange({ from: '2026-08-10', to: '' }, '2026-08-20')).toEqual({
        from: '2026-08-10',
        to: '2026-08-20',
      })
      expect(addToRange({ from: '2026-08-20', to: '' }, '2026-08-10')).toEqual({
        from: '2026-08-10',
        to: '2026-08-20',
      })
    })

    it('同日二次点击得到单日区间', () => {
      expect(addToRange({ from: '2026-08-19', to: '' }, '2026-08-19')).toEqual({
        from: '2026-08-19',
        to: '2026-08-19',
      })
    })

    it('已完整区间（含单日）再点击：重新以当日为起点', () => {
      expect(addToRange({ from: '2026-08-10', to: '2026-08-20' }, '2026-09-01')).toEqual({
        from: '2026-09-01',
        to: '',
      })
      expect(addToRange({ from: '2026-08-19', to: '2026-08-19' }, '2026-09-01')).toEqual({
        from: '2026-09-01',
        to: '',
      })
    })

    it('不修改入参对象', () => {
      const range = { from: '2026-08-10', to: '' }
      addToRange(range, '2026-08-20')
      expect(range).toEqual({ from: '2026-08-10', to: '' })
    })
  })

  describe('isInRange', () => {
    it('空区间恒为 false', () => {
      expect(isInRange(EMPTY_RANGE, '2026-08-19')).toBe(false)
    })

    it('只有 from 时仅 from 当日选中', () => {
      expect(isInRange({ from: '2026-08-19', to: '' }, '2026-08-19')).toBe(true)
      expect(isInRange({ from: '2026-08-19', to: '' }, '2026-08-20')).toBe(false)
    })

    it('完整区间含端点', () => {
      const range = { from: '2026-08-10', to: '2026-08-20' }
      expect(isInRange(range, '2026-08-09')).toBe(false)
      expect(isInRange(range, '2026-08-10')).toBe(true)
      expect(isInRange(range, '2026-08-15')).toBe(true)
      expect(isInRange(range, '2026-08-20')).toBe(true)
      expect(isInRange(range, '2026-08-21')).toBe(false)
    })
  })

  describe('getRangePosition', () => {
    it('未选中返回 null', () => {
      expect(getRangePosition(EMPTY_RANGE, '2026-08-19')).toBeNull()
      expect(getRangePosition({ from: '2026-08-10', to: '2026-08-20' }, '2026-08-21')).toBeNull()
    })

    it('单日区间返回 single', () => {
      expect(getRangePosition({ from: '2026-08-19', to: '2026-08-19' }, '2026-08-19')).toBe('single')
    })

    it('start / middle / end 位置', () => {
      const range = { from: '2026-08-10', to: '2026-08-20' }
      expect(getRangePosition(range, '2026-08-10')).toBe('start')
      expect(getRangePosition(range, '2026-08-15')).toBe('middle')
      expect(getRangePosition(range, '2026-08-20')).toBe('end')
    })

    it('只有 from 时视为 start', () => {
      expect(getRangePosition({ from: '2026-08-10', to: '' }, '2026-08-10')).toBe('start')
    })
  })

  describe('toggleDate', () => {
    it('未选中则追加并保持升序', () => {
      expect(toggleDate(['2026-08-20'], '2026-08-10')).toEqual(['2026-08-10', '2026-08-20'])
    })

    it('已选中则移除', () => {
      expect(toggleDate(['2026-08-10', '2026-08-20'], '2026-08-10')).toEqual(['2026-08-20'])
    })

    it('不修改入参数组', () => {
      const values = ['2026-08-20']
      toggleDate(values, '2026-08-10')
      expect(values).toEqual(['2026-08-20'])
    })
  })
})
