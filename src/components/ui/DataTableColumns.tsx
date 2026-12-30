import { useLayoutEffect, useState } from 'react'
import { Button } from './Button'
import type { Column } from './DataTable'

interface Preferences {
  adjusted?: string
  order: string[]
  hidden: string[]
  widths: Record<string, number>
}

const defaults: Preferences = { order: [], hidden: [], widths: {} }

function minimum<T>({ minWidth }: Column<T>) {
  return minWidth && Number.isFinite(minWidth) ? Math.max(40, Math.ceil(minWidth)) : 64
}

function maximum<T>(column: Column<T>) {
  return Math.max(4096, minimum(column) + 320)
}

function read(key: string): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (Array.isArray(value?.order) && Array.isArray(value.hidden) &&
        value.widths && typeof value.widths === 'object' && !Array.isArray(value.widths) &&
        [...value.order, ...value.hidden].every((id) => typeof id === 'string')) {
      return value
    }
  } catch {
    // 禁用存储或数据损坏时使用默认布局。
  }
  return defaults
}

export function useColumnPreferences<T>(columns: Column<T>[], enabled?: boolean, id?: string) {
  const key = enabled && id ? 'non-ui:columns:v1:' + id : ''
  const [state, setState] = useState({ key: '', value: defaults })
  // 首次渲染与 SSR 一致，切换表标识时不沿用上一张表的偏好。
  useLayoutEffect(() => {
    if (key !== state.key) setState({ key, value: key ? read(key) : defaults })
  }, [key, state.key])
  const value = key === state.key ? state.value : defaults
  const byKey = new Map(columns.map((column) => [column.key, column]))
  const ids = new Set(columns.map((column) => column.key))
  const order = enabled ? [...new Set([...value.order.filter((id) => ids.has(id)), ...ids])] : [...ids]
  const adjusted = typeof value.adjusted === 'string' && ids.has(value.adjusted) ? value.adjusted : undefined
  const hidden = value.hidden.filter((id) => ids.has(id))
  const widths = new Map<string, number>()
  if (enabled) {
    for (const column of columns) {
      const width = value.widths[column.key]
      if (Number.isFinite(width) && width > 0 && width <= maximum(column)) {
        widths.set(column.key, Math.max(minimum(column), Math.round(width)))
      }
    }
  }
  function save(change?: Partial<Preferences>) {
    const next = change ? { order, hidden, adjusted, widths: Object.fromEntries(widths), ...change } : defaults
    setState({ key, value: next })
    if (!key) return
    try {
      if (change) localStorage.setItem(key, JSON.stringify(next))
      else localStorage.removeItem(key)
    } catch {
      // 配额不足时仍允许在当前页面调整。
    }
  }

  return {
    columns: enabled ? order.map((id) => byKey.get(id)!) : columns,
    hidden: new Set(hidden),
    setHidden: (keys: Set<string>) => save({ hidden: [...keys] }),
    widths, adjusted,
    reset: () => save(),
    resize: (adjusted: string, sizes: Map<string, number>) => save({ adjusted, widths: Object.fromEntries(sizes) }),
    swap(a: string, b: string) {
      save({ order: order.map((id) => id === a ? b : id === b ? a : id) })
    },
  }
}

type Settings<T> = ReturnType<typeof useColumnPreferences<T>>

export function ColumnSettings<T>({ columns, settings, sizes }: {
  columns: Column<T>[]
  settings: Settings<T>
  sizes: number[]
}) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  return (
    <>
      <Button type="button" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>列设置</Button>
      {open && (
        <div className="basis-full min-w-0 rounded-md border border-border bg-surface p-3 text-sm shadow-raised">
          {columns.map((column, index) => {
            const { key, title, fixed } = column
            const min = minimum(column)
            const measured = sizes[index] || settings.widths.get(key) || 150
            const width = Math.min(maximum(column), Math.max(min, Math.round(measured)))
            function resize(next: number) {
              // 首次调整时冻结其余可见列的实测宽度，避免自动布局重新分配。
              const widths = new Map(settings.widths)
              columns.forEach((item, i) => {
                if (!widths.has(item.key) && sizes[i]) {
                  widths.set(item.key, Math.min(maximum(item), Math.max(minimum(item), Math.round(sizes[i]))))
                }
              })
              widths.set(key, next)
              settings.resize(key, widths)
            }
            return (
              <div key={key} className="flex flex-wrap items-center gap-2 py-1">
                <span className="w-24 break-all">{title}</span>
                <input
                  type="range"
                  aria-label={title + '列宽'}
                  className="min-w-20 flex-1 accent-accent focus-visible:ring-2 focus-visible:ring-focus"
                  min={min}
                  max={maximum(column)}
                  value={width}
                  onChange={(event) => resize(event.target.valueAsNumber)}
                />
                <span className="w-14 text-right tabular-nums">{width}px</span>
                {[-1, 1].map((step) => {
                  const other = columns[index + step]
                  const label = step < 0 ? '左移' : '右移'
                  return (
                    <Button
                      key={step}
                      type="button"
                      size="sm"
                      aria-label={label + title}
                      disabled={!other || other.fixed !== fixed}
                      onClick={() => {
                        settings.swap(key, other.key)
                        setMessage(title + '已移至第 ' + (index + step + 1) + ' 列')
                      }}
                    >{label}</Button>
                  )
                })}
              </div>
            )
          })}
          <span role="status" className="sr-only">{message}</span>
          <Button type="button" size="sm" onClick={() => {
            settings.reset()
            setMessage('已重置列设置')
          }}>重置列设置</Button>
        </div>
      )}
    </>
  )
}

export { minimum as minimumColumnWidth }
