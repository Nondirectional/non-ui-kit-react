import { useState } from 'react'
import { Checkbox } from '@non/ui'

const PACKING_ITEMS = [
  { id: 'lid', label: '杯盖' },
  { id: 'straw', label: '吸管' },
  { id: 'napkin', label: '纸巾' },
  { id: 'sleeve', label: '杯套' },
]

export default function CheckboxExample() {
  const [selected, setSelected] = useState<string[]>(['lid', 'straw'])
  const allSelected = selected.length === PACKING_ITEMS.length
  const partiallySelected = selected.length > 0 && !allSelected
  const selectedLabels = PACKING_ITEMS.filter((item) => selected.includes(item.id)).map(
    (item) => item.label,
  )

  const toggleItem = (id: string, checked: boolean) => {
    setSelected((current) => {
      if (!checked) return current.filter((itemId) => itemId !== id)
      if (current.includes(id)) return current
      return [...current, id]
    })
  }

  const toggleAll = (checked: boolean | 'indeterminate') => {
    setSelected(checked === false ? [] : PACKING_ITEMS.map((item) => item.id))
  }

  return (
    <div className="w-full space-y-4">
      <div className="rounded-md border border-border bg-bg">
        <div className="flex items-start gap-3 border-b border-border p-3">
          <Checkbox
            id="example-pack-all"
            checked={allSelected ? true : partiallySelected ? 'indeterminate' : false}
            onCheckedChange={toggleAll}
            aria-describedby="example-pack-all-hint"
            className="mt-0.5"
          />
          <div className="min-w-0">
            <label
              htmlFor="example-pack-all"
              className="cursor-pointer text-sm font-medium text-fg"
            >
              全选附加物
            </label>
            <p id="example-pack-all-hint" className="mt-0.5 text-xs text-fg-muted">
              部分选中时显示半选状态。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 p-3">
          {PACKING_ITEMS.map((item) => {
            const checked = selected.includes(item.id)
            return (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-sm border border-border bg-surface px-3 py-2"
              >
                <Checkbox
                  id={`example-pack-${item.id}`}
                  checked={checked}
                  onCheckedChange={(nextChecked) => toggleItem(item.id, nextChecked === true)}
                />
                <label
                  htmlFor={`example-pack-${item.id}`}
                  className="cursor-pointer text-sm text-fg"
                >
                  {item.label}
                </label>
              </div>
            )
          })}
        </div>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-fg-muted">已选附加物</p>
          <span className="font-mono text-xs text-fg-subtle">
            {selected.length}/{PACKING_ITEMS.length}
          </span>
        </div>
        <p className="mt-1 wrap-anywhere text-sm text-fg" role="status" aria-live="polite">
          {selectedLabels.length > 0 ? selectedLabels.join('、') : '尚未勾选附加物'}
        </p>
      </div>
    </div>
  )
}
