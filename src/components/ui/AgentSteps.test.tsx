import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AgentSteps, type AgentStepItem } from './AgentSteps'

const ITEMS: AgentStepItem[] = [
  { id: '1', title: '解析提问', description: '提取门店范围', status: 'done' },
  { id: '2', title: '查询库存', status: 'active' },
  { id: '3', title: '生成汇总', status: 'pending' },
  { id: '4', title: '校验权限', status: 'error' },
  { id: '5', title: '旧版导出', status: 'cancelled' },
]

describe('AgentSteps 进度与状态', () => {
  it('标题、计数与 progressbar 口径：分母排除 cancelled，分子只算 done', () => {
    render(<AgentSteps items={ITEMS} />)
    expect(screen.getByText('执行计划')).toBeInTheDocument()
    expect(screen.getByText('1 / 4')).toBeInTheDocument()
    const bar = screen.getByRole('progressbar', { name: '执行进度' })
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '4')
    expect(bar).toHaveAttribute('aria-valuenow', '1')
    expect(bar).toHaveAttribute('aria-valuetext', '1 / 4')
    expect(bar).toHaveClass('shadow-inset')
    expect(bar.firstElementChild).toHaveStyle({ width: '25%' })
  })

  it('全 cancelled 或空列表：total=0 不渲染 progressbar', () => {
    const { rerender } = render(
      <AgentSteps items={[{ id: 'x', title: '已取消', status: 'cancelled' }]} />,
    )
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.getByText('0 / 0')).toBeInTheDocument()
    rerender(<AgentSteps items={[]} />)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.getByText('0 / 0')).toBeInTheDocument()
  })

  it('五种状态均显示可读状态文案与描述，不只靠颜色', () => {
    const { container } = render(<AgentSteps items={ITEMS} />)
    for (const label of ['已完成', '进行中', '待执行', '失败', '已取消']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    expect(screen.getByText('提取门店范围')).toBeInTheDocument()
    expect(screen.getByText('解析提问')).toBeInTheDocument()
    expect(screen.getByText('旧版导出')).toHaveClass('line-through')
    // 图标与状态共现：done/error/cancelled/pending 用 svg，active 用 animate-pulse 圆点
    const rows = container.querySelectorAll('li')
    expect(rows).toHaveLength(5)
    expect(rows[0].querySelector('svg.text-success')).toBeInTheDocument()
    expect(rows[1].querySelector('.animate-pulse')).toBeInTheDocument()
    expect(rows[2].querySelector('svg.text-fg-subtle')).toBeInTheDocument()
    expect(rows[3].querySelector('svg.text-danger')).toBeInTheDocument()
    expect(rows[4].querySelector('svg.text-fg-subtle')).toBeInTheDocument()
  })

  it('statusLabels 单键覆盖合并，其余保留默认；title 可覆盖', () => {
    render(
      <AgentSteps
        items={ITEMS}
        title="调查计划"
        labels={{ statusLabels: { active: '正在查询' } }}
      />,
    )
    expect(screen.getByText('调查计划')).toBeInTheDocument()
    expect(screen.getByText('正在查询')).toBeInTheDocument()
    expect(screen.getByText('已完成')).toBeInTheDocument()
    expect(screen.getByText('待执行')).toBeInTheDocument()
  })

  it('expandRemaining / collapseRemaining 文案可覆盖', () => {
    const { container } = render(
      <AgentSteps
        items={ITEMS}
        maxVisible={2}
        labels={{
          expandRemaining: (n) => `More (${n})`,
          collapseRemaining: 'Less',
        }}
      />,
    )
    expect(screen.getByText('More (3)')).toBeInTheDocument()
    const details = container.querySelector('details')!
    details.open = true
    fireEvent(details, new Event('toggle', { bubbles: true }))
    expect(screen.getByText('Less')).toBeInTheDocument()
  })

  it('className 追加不丢基础类', () => {
    const { container } = render(<AgentSteps items={ITEMS} className="mt-2" />)
    expect(container.firstElementChild).toHaveClass('mt-2', 'min-w-0')
    expect(container.firstElementChild).not.toHaveClass('shadow-card', 'border-border', 'bg-surface', 'p-3')
  })
})

describe('AgentSteps maxVisible 折叠', () => {
  it('默认全显不渲染 Disclosure', () => {
    const { container } = render(<AgentSteps items={ITEMS} />)
    expect(container.querySelectorAll('details')).toHaveLength(0)
    expect(screen.getByText('生成汇总')).toBeInTheDocument()
  })

  it('maxVisible 超出时显示前 N 条，其余折叠可展开收起', () => {
    const { container } = render(<AgentSteps items={ITEMS} maxVisible={2} />)
    expect(screen.getByText('解析提问')).toBeInTheDocument()
    expect(screen.getByText('查询库存')).toBeInTheDocument()
    const details = container.querySelector('details')!
    expect(details).not.toHaveAttribute('open')
    expect(screen.getByText('展开其余 3 步')).toBeInTheDocument()

    details.open = true
    fireEvent(details, new Event('toggle', { bubbles: true }))
    expect(details).toHaveAttribute('open')
    expect(screen.getByText('生成汇总')).toBeInTheDocument()
    expect(screen.getByText('收起其余步骤')).toBeInTheDocument()

    details.open = false
    fireEvent(details, new Event('toggle', { bubbles: true }))
    expect(screen.getByText('展开其余 3 步')).toBeInTheDocument()
  })

  it('maxVisible >= items.length 时全显', () => {
    const { container } = render(<AgentSteps items={ITEMS} maxVisible={10} />)
    expect(container.querySelectorAll('details')).toHaveLength(0)
    expect(screen.getByText('旧版导出')).toBeInTheDocument()
  })
})
