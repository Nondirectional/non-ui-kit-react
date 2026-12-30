import { useState } from 'react'
import { vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { CalendarPanel, DatePicker } from './DatePicker'
import { todayInput } from '../../utils/date'
import { EMPTY_RANGE } from '../../utils/dateSelection'
import type { DateRange } from '../../utils/dateSelection'

/** 打开弹层：click 触发器（jsdom 无 pointerType，radix 走非 mouse 的 click 打开分支） */
function openPanel(triggerName: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name: triggerName }))
  return screen.getByRole('dialog', { name: '选择日期' })
}

describe('DatePicker 封装', () => {
  it('回显：value 显示在触发器，空值显示 placeholder', () => {
    const { rerender } = render(<DatePicker value="2026-08-19" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /2026-08-19/ })).toHaveTextContent('2026-08-19')
    rerender(<DatePicker value="" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: '选择日期' })).toHaveTextContent('选择日期')
  })

  it('弹层使用 shadow-float 并保留 data-mobile-sheet 与原有边框', () => {
    render(<DatePicker value="" onChange={() => {}} />)
    const panel = openPanel('选择日期')
    expect(panel).toHaveClass('shadow-float', 'border', 'border-border')
    expect(panel).toHaveAttribute('data-mobile-sheet')
    expect(panel).not.toHaveClass('shadow-lg')
  })

  it('打开弹层点选日期，回调 yyyy-MM-dd 并收起', () => {
    const onChange = vi.fn()
    render(<DatePicker value="2026-08-19" onChange={onChange} />)
    const panel = openPanel(/2026-08-19/)
    // 初始展示月 = 选中值所在月（2026年8月，8 月 1 日周六落在首行第 6 列）
    expect(screen.getByText('2026年8月')).toBeInTheDocument()
    expect(panel).toHaveTextContent('19')
    fireEvent.click(screen.getByRole('button', { name: '2026年8月20日' }))
    expect(onChange).toHaveBeenCalledWith('2026-08-20')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('翻月：上个月按钮切换表头，可选中上月日期', () => {
    const onChange = vi.fn()
    render(<DatePicker value="2026-08-19" onChange={onChange} />)
    openPanel(/2026-08-19/)
    fireEvent.click(screen.getByRole('button', { name: '上个月' }))
    expect(screen.getByText('2026年7月')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '2026年7月15日' }))
    expect(onChange).toHaveBeenCalledWith('2026-07-15')
  })

  it('下个月按钮跨年翻到下一年 1 月', () => {
    const onChange = vi.fn()
    render(<DatePicker value="2026-12-15" onChange={onChange} />)
    openPanel(/2026-12-15/)
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    expect(screen.getByText('2027年1月')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '2027年1月8日' }))
    expect(onChange).toHaveBeenCalledWith('2027-01-08')
  })

  it('今天快捷按钮回调本地今天', () => {
    const onChange = vi.fn()
    render(<DatePicker value="" onChange={onChange} />)
    openPanel('选择日期')
    fireEvent.click(screen.getByRole('button', { name: '今天' }))
    expect(onChange).toHaveBeenCalledWith(todayInput())
  })

  it('有值且 clearable 时清除回调空串并收起', () => {
    const onChange = vi.fn()
    render(<DatePicker value="2026-08-19" onChange={onChange} />)
    openPanel(/2026-08-19/)
    fireEvent.click(screen.getByRole('button', { name: '清除' }))
    expect(onChange).toHaveBeenCalledWith('')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('clearable=false 时不渲染清除按钮', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} clearable={false} />)
    openPanel(/2026-08-19/)
    expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument()
  })

  it('max 之后的日期禁用、max 当日可选', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} max="2026-08-19" />)
    openPanel(/2026-08-19/)
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月31日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月19日' })).toBeEnabled()
  })

  it('「今天」快捷按钮同样受 max 约束：max 早于今天时禁用，晚于今天时可用', () => {
    const { unmount } = render(<DatePicker value="" onChange={() => {}} max="2020-01-01" />)
    openPanel('选择日期')
    expect(screen.getByRole('button', { name: '今天' })).toBeDisabled()
    unmount()
    render(<DatePicker value="" onChange={() => {}} max="2999-12-31" />)
    openPanel('选择日期')
    expect(screen.getByRole('button', { name: '今天' })).toBeEnabled()
  })

  it('min 之前的日期禁用、min 当日可选', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} min="2026-08-19" />)
    openPanel(/2026-08-19/)
    expect(screen.getByRole('button', { name: '2026年8月18日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月1日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月19日' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toBeEnabled()
  })

  it('min 与 max 同时存在时只有区间内可选', () => {
    render(
      <DatePicker value="2026-08-19" onChange={() => {}} min="2026-08-10" max="2026-08-20" />,
    )
    openPanel(/2026-08-19/)
    expect(screen.getByRole('button', { name: '2026年8月9日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月21日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月10日' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toBeEnabled()
  })

  it('「今天」快捷按钮同样受 min 约束：min 晚于今天时禁用，早于今天时可用', () => {
    const { unmount } = render(<DatePicker value="" onChange={() => {}} min="2999-12-31" />)
    openPanel('选择日期')
    expect(screen.getByRole('button', { name: '今天' })).toBeDisabled()
    unmount()
    render(<DatePicker value="" onChange={() => {}} min="2020-01-01" />)
    openPanel('选择日期')
    expect(screen.getByRole('button', { name: '今天' })).toBeEnabled()
  })

  it('min 早于当前展示月时，可翻到 min 之前的月份但日期仍禁用', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} min="2026-08-15" />)
    openPanel(/2026-08-19/)
    fireEvent.click(screen.getByRole('button', { name: '上个月' }))
    expect(screen.getByText('2026年7月')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026年7月31日' })).toBeDisabled()
  })

  it('disabled 触发器不可打开弹层', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} disabled />)
    const trigger = screen.getByRole('button', { name: /2026-08-19/ })
    expect(trigger).toBeDisabled()
    fireEvent.click(trigger)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('id 落在触发器上（label htmlFor / E2E id locator 依赖）', () => {
    render(<DatePicker id="tf-due" value="" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: '选择日期' })).toHaveAttribute('id', 'tf-due')
  })

  it('aria-label 透传到触发器作为可访问名', () => {
    render(<DatePicker aria-label="日报日期" value="" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: '日报日期' })).toBeInTheDocument()
  })

  it('className 追加且不丢基础类', () => {
    render(<DatePicker value="" onChange={() => {}} className="w-36" />)
    const trigger = screen.getByRole('button', { name: '选择日期' })
    expect(trigger).toHaveClass('w-36')
    expect(trigger).toHaveClass('border-border-strong', 'bg-surface', 'text-sm')
  })
})

/** 打开弹层并返回当前聚焦元素的 aria-label（用于键盘导航断言） */
function activeLabel(): string | null {
  const el = document.activeElement as HTMLElement | null
  return el?.getAttribute('aria-label') ?? null
}

describe('DatePicker P0：ARIA 语义与 data 属性', () => {
  it('grid / columnheader / gridcell 语义与 aria-selected', () => {
    render(
      <DatePicker value="2026-08-19" onChange={() => {}} today="2026-08-19" />,
    )
    openPanel(/2026-08-19/)
    const grid = screen.getByRole('grid', { name: '2026年8月' })
    expect(grid.tagName).toBe('TABLE')
    expect(grid).not.toHaveAttribute('aria-multiselectable')
    const headers = screen.getAllByRole('columnheader')
    expect(headers.map((h) => h.textContent)).toEqual(['一', '二', '三', '四', '五', '六', '日'])
    headers.forEach((h) => {
      expect(h).toHaveAttribute('scope', 'col')
      expect(h).not.toHaveAttribute('aria-hidden')
    })
    const selectedCell = screen
      .getByRole('button', { name: '2026年8月19日' })
      .closest('td')!
    expect(selectedCell).toHaveAttribute('role', 'gridcell')
    expect(selectedCell).toHaveAttribute('aria-selected', 'true')
    const otherCell = screen
      .getByRole('button', { name: '2026年8月20日' })
      .closest('td')!
    expect(otherCell).toHaveAttribute('aria-selected', 'false')
  })

  it('日期按钮输出 data-day / data-selected / data-today / data-disabled', () => {
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        max="2026-08-25"
      />,
    )
    openPanel(/2026-08-19/)
    const todayBtn = screen.getByRole('button', { name: '2026年8月19日' })
    expect(todayBtn).toHaveAttribute('data-day', '2026-08-19')
    expect(todayBtn).toHaveAttribute('data-selected', 'true')
    expect(todayBtn).toHaveAttribute('data-today', 'true')
    expect(todayBtn).not.toHaveAttribute('data-disabled')
    const disabledBtn = screen.getByRole('button', { name: '2026年8月26日' })
    expect(disabledBtn).toBeDisabled()
    expect(disabledBtn).toHaveAttribute('data-disabled', 'true')
    expect(disabledBtn).not.toHaveAttribute('data-selected')
    expect(disabledBtn).not.toHaveAttribute('data-today')
  })

  it('月份标题为 live region，可覆盖 today 注入', () => {
    render(<DatePicker value="" onChange={() => {}} today="2026-08-19" />)
    openPanel('选择日期')
    expect(screen.getByText('2026年8月')).toHaveAttribute('role', 'status')
    expect(screen.getByText('2026年8月')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: '2026年8月19日' })).toHaveAttribute('data-today', 'true')
    fireEvent.click(screen.getByRole('button', { name: '今天' }))
  })
})

describe('DatePicker P0：键盘导航', () => {
  it('打开后聚焦选中日；方向键移动并维护 roving tabindex', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} today="2026-08-19" />)
    openPanel(/2026-08-19/)
    expect(activeLabel()).toBe('2026年8月19日')
    const btn19 = screen.getByRole('button', { name: '2026年8月19日' })
    expect(btn19).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toHaveAttribute('tabindex', '-1')

    fireEvent.keyDown(btn19, { key: 'ArrowRight' })
    expect(activeLabel()).toBe('2026年8月20日')
    const btn20 = screen.getByRole('button', { name: '2026年8月20日' })
    expect(btn20).toHaveAttribute('tabindex', '0')
    expect(btn19).toHaveAttribute('tabindex', '-1')

    fireEvent.keyDown(btn20, { key: 'ArrowDown' })
    expect(activeLabel()).toBe('2026年8月27日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowUp' })
    expect(activeLabel()).toBe('2026年8月20日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowLeft' })
    expect(activeLabel()).toBe('2026年8月19日')
  })

  it('初始焦点优先级：今天 > 首个可选日；选中值优先于今天', () => {
    const { unmount } = render(
      <DatePicker value="" onChange={() => {}} today="2026-08-19" />,
    )
    openPanel('选择日期')
    expect(activeLabel()).toBe('2026年8月19日')
    unmount()

    render(<DatePicker value="2026-08-05" onChange={() => {}} today="2026-08-19" />)
    openPanel(/2026-08-05/)
    expect(activeLabel()).toBe('2026年8月5日')
  })

  it('PageUp/PageDown 翻月并跨月聚焦，Shift+方向键翻月/翻年', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} today="2026-08-19" />)
    openPanel(/2026-08-19/)
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'PageUp' })
    expect(screen.getByText('2026年7月')).toBeInTheDocument()
    expect(activeLabel()).toBe('2026年7月19日')

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'PageDown' })
    expect(screen.getByText('2026年8月')).toBeInTheDocument()
    expect(activeLabel()).toBe('2026年8月19日')

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowRight', shiftKey: true })
    expect(screen.getByText('2026年9月')).toBeInTheDocument()
    expect(activeLabel()).toBe('2026年9月19日')

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown', shiftKey: true })
    expect(screen.getByText('2027年9月')).toBeInTheDocument()
    expect(activeLabel()).toBe('2027年9月19日')

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'PageUp', shiftKey: true })
    expect(screen.getByText('2026年9月')).toBeInTheDocument()
    expect(activeLabel()).toBe('2026年9月19日')
  })

  it('Home/End 跳到周首/周末（周一起始）', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} today="2026-08-19" />)
    openPanel(/2026-08-19/)
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Home' })
    expect(activeLabel()).toBe('2026年8月17日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'End' })
    expect(activeLabel()).toBe('2026年8月23日')
  })

  it('键盘移动跳过禁用日与隐藏日', () => {
    render(
      <DatePicker
        value="2026-08-21"
        onChange={() => {}}
        today="2026-08-21"
        disabledDates={{ dayOfWeek: [0, 6] }}
        hiddenDates="2026-08-24"
      />,
    )
    openPanel(/2026-08-21/)
    // 周五 → 周六/周日禁用、周一隐藏 → 落在周二 8 月 25 日
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowRight' })
    expect(activeLabel()).toBe('2026年8月25日')
  })

  it('跨月时自动切换视图并受 startMonth/endMonth 约束', () => {
    render(
      <DatePicker
        value="2026-08-31"
        onChange={() => {}}
        today="2026-08-31"
        startMonth={{ y: 2026, m: 8 }}
        endMonth={{ y: 2026, m: 9 }}
      />,
    )
    openPanel(/2026-08-31/)
    expect(screen.getByRole('button', { name: '上个月' })).toBeDisabled()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowRight' })
    expect(screen.getByText('2026年9月')).toBeInTheDocument()
    expect(activeLabel()).toBe('2026年9月1日')
    expect(screen.getByRole('button', { name: '下个月' })).toBeDisabled()
    // 已到最晚月份：继续翻月不移动，但仍可在当月内移动
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'PageDown' })
    expect(activeLabel()).toBe('2026年9月1日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowRight' })
    expect(activeLabel()).toBe('2026年9月2日')
  })

  it('autoFocus=false 时打开不强制聚焦日期格', () => {
    render(
      <DatePicker value="2026-08-19" onChange={() => {}} today="2026-08-19" autoFocus={false} />,
    )
    openPanel(/2026-08-19/)
    expect(activeLabel()).not.toBe('2026年8月19日')
  })
})

describe('DatePicker P0：受控月份、下拉跳转与边界', () => {
  it('month 受控：显示受控月，翻月只回调 onMonthChange', () => {
    const onMonthChange = vi.fn()
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        month={{ y: 2026, m: 7 }}
        onMonthChange={onMonthChange}
      />,
    )
    openPanel(/2026-08-19/)
    expect(screen.getByText('2026年7月')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    expect(onMonthChange).toHaveBeenCalledWith({ y: 2026, m: 8 })
    expect(screen.getByText('2026年7月')).toBeInTheDocument()
  })

  it('defaultMonth 决定非受控初始月，翻月触发 onMonthChange', () => {
    const onMonthChange = vi.fn()
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        defaultMonth={{ y: 2026, m: 3 }}
        onMonthChange={onMonthChange}
      />,
    )
    openPanel(/2026-08-19/)
    expect(screen.getByText('2026年3月')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    expect(screen.getByText('2026年4月')).toBeInTheDocument()
    expect(onMonthChange).toHaveBeenCalledWith({ y: 2026, m: 4 })
  })

  it('captionLayout=dropdown 可跳转月份与年份', () => {
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        captionLayout="dropdown"
      />,
    )
    openPanel(/2026-08-19/)
    const monthSelect = screen.getByRole('combobox', { name: '月份' })
    const yearSelect = screen.getByRole('combobox', { name: '年份' })
    fireEvent.change(monthSelect, { target: { value: '3' } })
    expect(screen.getByRole('grid', { name: '2026年3月' })).toBeInTheDocument()
    fireEvent.change(yearSelect, { target: { value: '2027' } })
    expect(screen.getByRole('grid', { name: '2027年3月' })).toBeInTheDocument()
  })

  it('startMonth/endMonth 禁用越界翻月按钮', () => {
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        startMonth={{ y: 2026, m: 8 }}
        endMonth={{ y: 2026, m: 10 }}
      />,
    )
    openPanel(/2026-08-19/)
    expect(screen.getByRole('button', { name: '上个月' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    expect(screen.getByText('2026年10月')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '下个月' })).toBeDisabled()
  })
})

describe('DatePicker P1：Matcher、插槽与显示选项', () => {
  it('disabledDates 与 min/max 叠加；今天按钮同样受约束', () => {
    const onChange = vi.fn()
    render(
      <DatePicker
        value="2026-08-19"
        onChange={onChange}
        today="2026-08-22"
        min="2026-08-10"
        max="2026-08-30"
        disabledDates={{ dayOfWeek: [0, 6] }}
      />,
    )
    openPanel(/2026-08-19/)
    // 8 月 22 日是周六 → 禁用（今天按钮也禁用）
    expect(screen.getByRole('button', { name: '2026年8月22日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月16日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月9日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月31日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月19日' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '今天' })).toBeDisabled()
  })

  it('hiddenDates 不渲染按钮、不可聚焦', () => {
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        hiddenDates={['2026-08-20']}
      />,
    )
    openPanel(/2026-08-19/)
    expect(screen.queryByRole('button', { name: '2026年8月20日' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026年8月19日' })).toBeInTheDocument()
  })

  it('modifiers + renderDay + footer', () => {
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        modifiers={{ booked: ['2026-08-19'], weekend: { dayOfWeek: [0, 6] } }}
        renderDay={(day) => (
          <span>
            {day.d}
            {day.modifiers.includes('booked') ? '*' : ''}
          </span>
        )}
        footer={<span>已选 1 天</span>}
      />,
    )
    openPanel(/2026-08-19/)
    const booked = screen.getByRole('button', { name: '2026年8月19日' })
    expect(booked).toHaveAttribute('data-modifiers', 'booked')
    expect(booked).toHaveTextContent('19*')
    expect(screen.getByRole('button', { name: '2026年8月16日' })).toHaveAttribute(
      'data-modifiers',
      'weekend',
    )
    expect(screen.getByText('已选 1 天')).toBeInTheDocument()
    expect(screen.getByText('已选 1 天').closest('[role="status"]')).toHaveAttribute(
      'aria-live',
      'polite',
    )
  })

  it('showOutsideDays 渲染补位日并可点选，weekStartsOn 旋转表头', () => {
    const onChange = vi.fn()
    render(
      <DatePicker
        value="2026-08-19"
        onChange={onChange}
        today="2026-08-19"
        showOutsideDays
        weekStartsOn={0}
      />,
    )
    openPanel(/2026-08-19/)
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      '日',
      '一',
      '二',
      '三',
      '四',
      '五',
      '六',
    ])
    const outside = screen.getByRole('button', { name: '2026年7月26日' })
    expect(outside).toHaveAttribute('data-outside', 'true')
    fireEvent.click(outside)
    expect(onChange).toHaveBeenCalledWith('2026-07-26')
  })

  it('showOutsideDays=false 时补位格渲染为空且不产生按钮', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} today="2026-08-19" />)
    openPanel(/2026-08-19/)
    expect(screen.queryByRole('button', { name: '2026年7月27日' })).not.toBeInTheDocument()
  })
})

describe('DatePicker P1：range / multiple 模式', () => {
  function RangeHarness({ initial = { from: '', to: '' } }: { initial?: DateRange }) {
    const [value, setValue] = useState<DateRange>(initial)
    return <DatePicker mode="range" value={value} onChange={setValue} today="2026-08-19" />
  }

  function MultipleHarness({ initial = [] }: { initial?: string[] }) {
    const [value, setValue] = useState<string[]>(initial)
    return <DatePicker mode="multiple" value={value} onChange={setValue} today="2026-08-19" />
  }

  it('range：首击设起点不收起，次击补全并收起，倒序点击归一化', () => {
    render(<RangeHarness />)
    openPanel('选择日期范围')
    const grid = screen.getByRole('grid', { name: '2026年8月' })
    expect(grid).toHaveAttribute('aria-multiselectable', 'true')

    fireEvent.click(screen.getByRole('button', { name: '2026年8月20日' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /2026-08-20 ~/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toHaveAttribute(
      'data-range-start',
      'true',
    )
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toHaveAttribute(
      'data-selected',
      'true',
    )

    // 倒序点击 10 日：归一化为 10 ~ 20 并收起
    fireEvent.click(screen.getByRole('button', { name: '2026年8月10日' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /2026-08-10 ~ 2026-08-20/ })).toBeInTheDocument()

    openPanel(/2026-08-10 ~ 2026-08-20/)
    expect(screen.getByRole('button', { name: '2026年8月10日' })).toHaveAttribute(
      'data-range-start',
      'true',
    )
    expect(screen.getByRole('button', { name: '2026年8月15日' })).toHaveAttribute(
      'data-range-middle',
      'true',
    )
    expect(screen.getByRole('button', { name: '2026年8月15日' })).toHaveAttribute(
      'data-selected',
      'true',
    )
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toHaveAttribute(
      'data-range-end',
      'true',
    )

    // 完整区间再点击：重新以当日为起点，保持打开
    fireEvent.click(screen.getByRole('button', { name: '2026年8月25日' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /2026-08-25 ~/ })).toBeInTheDocument()
  })

  it('range：清除回空区间并收起；今天按钮按状态机起区间', () => {
    render(<RangeHarness initial={{ from: '2026-08-10', to: '2026-08-20' }} />)
    openPanel(/2026-08-10 ~ 2026-08-20/)
    fireEvent.click(screen.getByRole('button', { name: '今天' }))
    expect(screen.getByRole('button', { name: /2026-08-19 ~/ })).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '清除' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择日期范围' })).toBeInTheDocument()
  })

  it('multiple：切换选中、升序回显、弹层不收起，清除回空数组', () => {
    render(<MultipleHarness />)
    openPanel('选择多个日期')
    expect(screen.getByRole('grid', { name: '2026年8月' })).toHaveAttribute(
      'aria-multiselectable',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: '2026年8月20日' }))
    fireEvent.click(screen.getByRole('button', { name: '2026年8月10日' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026-08-10、2026-08-20' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026年8月10日' })).toHaveAttribute(
      'data-selected',
      'true',
    )
    expect(screen.getByRole('button', { name: '2026年8月20日' })).toHaveAttribute(
      'data-selected',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: '2026年8月20日' }))
    expect(screen.getByRole('button', { name: '2026-08-10' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026年8月20日' })).not.toHaveAttribute(
      'data-selected',
    )

    fireEvent.click(screen.getByRole('button', { name: '清除' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '选择多个日期' })).toBeInTheDocument()
  })

  it('独立 CalendarPanel 支持 range 且点选补位日切换视图', () => {
    const onPick = vi.fn()
    render(
      <CalendarPanel
        mode="range"
        value={{ from: '', to: '' }}
        onPick={onPick}
        today="2026-08-19"
        showOutsideDays
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '2026年7月27日' }))
    expect(onPick).toHaveBeenCalledWith({ from: '2026-07-27', to: '' })
    expect(screen.getByRole('grid', { name: '2026年7月' })).toBeInTheDocument()
  })
})

describe('DatePicker P1：视图跟随与内部点选', () => {
  it('multiple 模式跨月点选不因锚点变化跳回旧月份', () => {
    function Harness() {
      const [value, setValue] = useState<string[]>(['2026-08-10'])
      return <DatePicker mode="multiple" value={value} onChange={setValue} today="2026-08-19" />
    }
    render(<Harness />)
    openPanel('2026-08-10')
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    expect(screen.getByText('2026年9月')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '2026年9月5日' }))
    expect(screen.getByText('2026年9月')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026-08-10、2026-09-05' })).toBeInTheDocument()
  })

  it('独立 CalendarPanel 外部 value 变化时跟随到对应月份', () => {
    const { rerender } = render(
      <CalendarPanel value="2026-08-19" onPick={() => {}} today="2026-08-19" />,
    )
    expect(screen.getByText('2026年8月')).toBeInTheDocument()
    rerender(<CalendarPanel value="2026-10-05" onPick={() => {}} today="2026-08-19" />)
    expect(screen.getByText('2026年10月')).toBeInTheDocument()
  })
})

describe('DatePicker 评审回归：边界、下拉年份与内部点选', () => {
  it('captionLayout=dropdown 的年份选项不受 min/max 限制', () => {
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        captionLayout="dropdown"
        min="2026-08-01"
        max="2026-12-31"
      />,
    )
    openPanel(/2026-08-19/)
    const yearSelect = screen.getByRole('combobox', { name: '年份' }) as HTMLSelectElement
    const years = Array.from(yearSelect.options).map((o) => Number(o.value))
    expect(years).toContain(2027)
    fireEvent.change(yearSelect, { target: { value: '2027' } })
    expect(screen.getByRole('grid', { name: '2027年8月' })).toBeInTheDocument()
  })

  it('内部点选未回写 value 时，不吞掉下一次外部 value 跟随', () => {
    const onPick = vi.fn()
    const { rerender } = render(
      <CalendarPanel value="2026-08-19" onPick={onPick} today="2026-08-19" />,
    )
    fireEvent.click(screen.getByRole('button', { name: '2026年8月20日' }))
    expect(onPick).toHaveBeenCalledWith('2026-08-20')
    rerender(<CalendarPanel value="2026-10-05" onPick={onPick} today="2026-08-19" />)
    expect(screen.getByText('2026年10月')).toBeInTheDocument()
  })

  it('range 清除回传冻结的 EMPTY_RANGE 引用', () => {
    const onChange = vi.fn()
    render(
      <DatePicker
        mode="range"
        value={{ from: '2026-08-10', to: '2026-08-20' }}
        onChange={onChange}
        today="2026-08-19"
      />,
    )
    openPanel(/2026-08-10 ~ 2026-08-20/)
    fireEvent.click(screen.getByRole('button', { name: '清除' }))
    expect(onChange.mock.calls[0][0]).toBe(EMPTY_RANGE)
    expect(Object.isFrozen(EMPTY_RANGE)).toBe(true)
  })

  it('startMonth/endMonth 同时禁用边界外日期与今天按钮', () => {
    render(
      <DatePicker
        value="2026-09-10"
        onChange={() => {}}
        today="2026-08-19"
        startMonth={{ y: 2026, m: 9 }}
        endMonth={{ y: 2026, m: 10 }}
        showOutsideDays
      />,
    )
    openPanel(/2026-09-10/)
    expect(screen.getByRole('button', { name: '今天' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年8月31日' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '2026年9月10日' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    expect(screen.getByRole('button', { name: '2026年11月1日' })).toBeDisabled()
  })

  it('multiple 移除最早选中日（锚点变化）时视图不跳动', () => {
    function Harness() {
      const [value, setValue] = useState<string[]>(['2026-08-10', '2026-09-05'])
      return <DatePicker mode="multiple" value={value} onChange={setValue} today="2026-08-19" />
    }
    render(<Harness />)
    openPanel('2026-08-10、2026-09-05')
    fireEvent.click(screen.getByRole('button', { name: '2026年8月10日' }))
    expect(screen.getByText('2026年8月')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026-09-05' })).toBeInTheDocument()
  })

  it('对称键位：Shift+ArrowLeft / Shift+ArrowUp / Shift+PageDown', () => {
    render(<DatePicker value="2026-08-19" onChange={() => {}} today="2026-08-19" />)
    openPanel(/2026-08-19/)
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowRight', shiftKey: true })
    expect(activeLabel()).toBe('2026年9月19日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowLeft', shiftKey: true })
    expect(activeLabel()).toBe('2026年8月19日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown', shiftKey: true })
    expect(activeLabel()).toBe('2027年8月19日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowUp', shiftKey: true })
    expect(activeLabel()).toBe('2026年8月19日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'PageUp', shiftKey: true })
    expect(activeLabel()).toBe('2025年8月19日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'PageDown', shiftKey: true })
    expect(activeLabel()).toBe('2026年8月19日')
  })

  it('weekStartsOn=0 时 Home/End 按周日~周六计算', () => {
    render(
      <DatePicker
        value="2026-08-19"
        onChange={() => {}}
        today="2026-08-19"
        weekStartsOn={0}
      />,
    )
    openPanel(/2026-08-19/)
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Home' })
    expect(activeLabel()).toBe('2026年8月16日')
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'End' })
    expect(activeLabel()).toBe('2026年8月22日')
  })

  it('独立 CalendarPanel 默认不 autoFocus，initialMonth 兼容别名生效', () => {
    render(
      <CalendarPanel
        value="2026-08-19"
        onPick={() => {}}
        today="2026-08-19"
        initialMonth={{ y: 2026, m: 3 }}
      />,
    )
    expect(screen.getByText('2026年3月')).toBeInTheDocument()
    expect(document.activeElement).not.toBe(
      screen.getByRole('button', { name: '2026年3月19日' }),
    )
  })
})

describe('DatePicker 复审补充：残留锚点与全禁用焦点回退', () => {
  it('内部点选未回写且翻月后，外部 value 等于当初点选日仍跟随', () => {
    const onPick = vi.fn()
    const { rerender } = render(
      <CalendarPanel value="2026-08-19" onPick={onPick} today="2026-08-19" />,
    )
    fireEvent.click(screen.getByRole('button', { name: '2026年8月20日' }))
    fireEvent.click(screen.getByRole('button', { name: '下个月' }))
    expect(screen.getByText('2026年9月')).toBeInTheDocument()
    rerender(<CalendarPanel value="2026-08-20" onPick={onPick} today="2026-08-19" />)
    expect(screen.getByText('2026年8月')).toBeInTheDocument()
  })

  it('所有日期不可选时打开弹层仍把焦点落在面板控件内', () => {
    render(
      <DatePicker
        value=""
        onChange={() => {}}
        today="2026-08-19"
        disabledDates={true}
      />,
    )
    const dialog = openPanel('选择日期')
    const active = document.activeElement as HTMLElement
    expect(dialog.contains(active)).toBe(true)
    expect(active).toBe(screen.getByRole('button', { name: '上个月' }))
  })
})
