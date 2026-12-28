import { useState } from 'react'
import { AgentSteps, type AgentStepItem } from '@non/ui'

const INITIAL: AgentStepItem[] = [
  { id: '1', title: '解析门店与时间范围', description: 'SH-042 · 本周', status: 'done' },
  { id: '2', title: '查询库存快照', status: 'done' },
  { id: '3', title: '核对在途补货单', description: '正在比对 8 条待入库记录', status: 'active' },
  { id: '4', title: '生成缺口明细', status: 'pending' },
  { id: '5', title: '推送第三方通知', status: 'cancelled' },
  { id: '6', title: '导出 PDF 报表', status: 'error' },
]

export default function AgentStepsExample() {
  const [items, setItems] = useState<AgentStepItem[]>(INITIAL)

  const advance = () => {
    setItems((prev) => {
      const activeIndex = prev.findIndex((item) => item.status === 'active')
      if (activeIndex === -1) return INITIAL
      const next = prev.map((item, index) =>
        index === activeIndex
          ? { ...item, status: 'done' as const }
          : index === activeIndex + 1 && item.status === 'pending'
            ? { ...item, status: 'active' as const }
            : item,
      )
      return next
    })
  }

  return (
    <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
      <div className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">maxVisible=3 折叠其余步骤</p>
        <div className="mt-3">
          <AgentSteps items={items} maxVisible={3} />
        </div>
        <button
          type="button"
          onClick={advance}
          className="mt-3 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          推进下一步
        </button>
      </div>

      <div className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">全显 + 自定义文案</p>
        <div className="mt-3">
          <AgentSteps
            items={items}
            title="调查进度"
            labels={{ statusLabels: { active: '执行中' } }}
          />
        </div>
      </div>
    </div>
  )
}
