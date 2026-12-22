import { useState } from 'react'
import { FilterBar, Input, Select, SelectItem } from '@non/ui'

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: '待制作' },
  { value: 'ready', label: '待取餐' },
  { value: 'done', label: '已完成' },
]

interface Filters {
  keyword: string
  status: string
}

const INITIAL_FILTERS: Filters = { keyword: '', status: 'all' }

export default function FilterBarExample() {
  const [draft, setDraft] = useState<Filters>({ ...INITIAL_FILTERS })
  const [applied, setApplied] = useState<Filters>({ ...INITIAL_FILTERS })
  const statusLabel =
    STATUS_OPTIONS.find((option) => option.value === applied.status)?.label ?? '全部状态'

  const applyFilters = () => {
    setApplied({ keyword: draft.keyword.trim(), status: draft.status })
  }

  const resetFilters = () => {
    setDraft({ ...INITIAL_FILTERS })
    setApplied({ ...INITIAL_FILTERS })
  }

  return (
    <div className="w-full space-y-4">
      <FilterBar onSearch={applyFilters} onReset={resetFilters}>
        <div className="grid min-w-44 flex-1 gap-3 lg:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="example-filter-keyword"
              className="mb-1.5 block text-xs font-medium text-fg-muted"
            >
              关键词
            </label>
            <Input
              id="example-filter-keyword"
              value={draft.keyword}
              placeholder="订单号或商品名称"
              onChange={(event) =>
                setDraft((current) => ({ ...current, keyword: event.target.value }))
              }
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor="example-filter-status"
              className="mb-1.5 block text-xs font-medium text-fg-muted"
            >
              订单状态
            </label>
            <Select
              id="example-filter-status"
              value={draft.status}
              onValueChange={(value) =>
                setDraft((current) => ({ ...current, status: value }))
              }
            >
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </div>
        </div>
      </FilterBar>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">已应用筛选</p>
        <p className="mt-1 wrap-anywhere text-sm text-fg" role="status" aria-live="polite">
          {applied.keyword ? `关键词“${applied.keyword}”` : '不限关键词'} · {statusLabel}
        </p>
        <p className="mt-1 text-xs text-fg-subtle">
          在输入框中按 Enter 或点击“查询”应用条件，重置会恢复默认值。
        </p>
      </div>
    </div>
  )
}
