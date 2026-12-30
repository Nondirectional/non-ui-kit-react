import type { FormEvent, ReactNode } from 'react'
import { Button } from './Button'
import { cn } from '../../cn'

interface FilterBarProps {
  /** 查询条件控件（Input / Select / DatePicker 等） */
  children: ReactNode
  /** 提交回调（回车或点查询触发；不传则不渲染查询按钮） */
  onSearch?: () => void
  /** 重置回调（不传则不渲染重置按钮） */
  onReset?: () => void
  /** 查询按钮 loading 态 */
  loading?: boolean
  /** 按钮文案定制（默认简体中文） */
  labels?: Partial<FilterBarLabels>
  /** 只追加布局类 */
  className?: string
}

export interface FilterBarLabels {
  reset: string
  search: string
}

const DEFAULT_LABELS: FilterBarLabels = { reset: '重置', search: '查询' }

/**
 * 查询条件条（列表页标配）：<form> 容器，左侧条件区自动换行，右侧重置/查询按钮；
 * 提交即 onSearch（回车可用），重置走 type=button 不触发表单提交。
 * 受控：只回调、不持有查询状态。文案默认简体中文，可经 labels 覆盖（i18n 场景）。
 * 颜色走语义 token，明暗免分支。
 */
export function FilterBar({
  children,
  onSearch,
  onReset,
  loading = false,
  labels,
  className,
}: FilterBarProps) {
  const l = { ...DEFAULT_LABELS, ...labels }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSearch?.()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-3 shadow-card transition-shadow focus-within:shadow-raised',
        className,
      )}
    >
      <div className="flex flex-1 flex-wrap items-end gap-3">{children}</div>
      <div className="flex items-center gap-2">
        {onReset && (
          <Button type="button" size="sm" variant="ghost" onClick={onReset}>
            {l.reset}
          </Button>
        )}
        {onSearch && (
          <Button type="submit" size="sm" variant="primary" loading={loading}>
            {l.search}
          </Button>
        )}
      </div>
    </form>
  )
}
