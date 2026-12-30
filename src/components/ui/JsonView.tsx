import { cn } from '../../cn'

export interface JsonViewProps {
  /** 任意可 JSON 序列化的值；序列化失败时退化为 String(value) */
  value: unknown
  /** 左上角标签（如「输入」「输出」） */
  label?: string
  /** 标签旁的等宽小标记（如工具名/类型） */
  tag?: string
  /** 内容区最大高度，默认 12rem（超出内部滚动） */
  maxHeight?: number | string
  /** 只追加布局类 */
  className?: string
}

/**
 * 只读 JSON 查看块：label + 可选 tag + 等宽 pre（默认 max-h-48 滚动）。
 * 用于调试面板 / 工具调用入参出参 / API 响应等只读展示；不做编辑与语法高亮，
 * 保持零依赖。序列化异常降级为 String(value)，不抛错。
 */
export function JsonView({ value, label, tag, maxHeight = '12rem', className }: JsonViewProps) {
  let text: string
  try {
    text = JSON.stringify(value, null, 2) ?? String(value)
  } catch {
    text = String(value)
  }

  return (
    <div className={cn('min-w-0', className)}>
      {(label || tag) && (
        <div className="mb-1 flex items-center gap-1.5">
          {label && <span className="text-xs font-medium text-fg-muted">{label}</span>}
          {tag && (
            <span className="rounded-sm bg-surface-hover px-1 py-0.5 font-mono text-[10px] text-fg-subtle">
              {tag}
            </span>
          )}
        </div>
      )}
      <pre
        style={{ maxHeight }}
        className="overflow-auto rounded-md border border-border bg-surface-hover p-2 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all text-fg-muted shadow-inset"
      >
        {text}
      </pre>
    </div>
  )
}
