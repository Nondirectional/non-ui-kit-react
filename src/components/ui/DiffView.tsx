import type { DiffLine } from '../../utils/diff'
import { cn } from '../../cn'

export const MAX_RENDER_LINES = 300

const ROW_CLASSES: Record<DiffLine['type'], string> = {
  del: 'bg-danger-soft text-danger',
  add: 'bg-success-soft text-success',
  ctx: 'text-fg-muted',
}

const ROW_MARKS: Record<DiffLine['type'], string> = {
  del: '−',
  add: '+',
  ctx: ' ',
}

export interface DiffViewProps {
  /** diffLines() 的输出行 */
  rows: DiffLine[]
  /** 最多渲染行数，默认 300（超出折叠为提示行，避免超大 diff 卡 UI） */
  maxLines?: number
  /** 只追加布局类 */
  className?: string
}

/**
 * 行级 diff 渲染：红删 / 绿增（语义 token soft 底），上下文弱化色；
 * 每行「标记 + 内容」等宽排布，长行自动换行。只负责展示，diff 计算由
 * utils/diff.ts 的 diffLines 完成（纯函数可单独测试）。
 */
export function DiffView({ rows, maxLines = MAX_RENDER_LINES, className }: DiffViewProps) {
  const shown = rows.slice(0, maxLines)
  const hidden = rows.length - shown.length

  return (
    <div className={cn('overflow-auto rounded-md border border-border bg-surface font-mono text-xs shadow-card', className)}>
      {shown.map((row, index) => (
        <div key={index} className={cn('flex gap-2 px-2 py-0.5', ROW_CLASSES[row.type])}>
          <span aria-hidden className="w-3 shrink-0 select-none text-center opacity-60">
            {ROW_MARKS[row.type]}
          </span>
          <span className="whitespace-pre-wrap break-all">{row.text || '\u00A0'}</span>
        </div>
      ))}
      {hidden > 0 && (
        <div className="border-t border-border px-2 py-1 text-xs text-fg-subtle">
          仅显示前 {maxLines} 行，另有 {hidden} 行未显示
        </div>
      )}
    </div>
  )
}
