import { useState } from 'react'
import { MultiSelect } from '@non/ui'

const MEMBERS = [
  { value: 'chen', label: '陈晨 · 门店运营' },
  { value: 'lin', label: '林夏 · 区域店长' },
  { value: 'zhou', label: '周予 · 供应链' },
  { value: 'xu', label: '许安 · 客服' },
  { value: 'shen', label: '沈禾 · 财务' },
]

export default function MultiSelectExample() {
  const [selected, setSelected] = useState(['chen', 'lin'])
  const selectedMembers = MEMBERS.filter((member) => selected.includes(member.value))

  return (
    <div className="w-full space-y-4">
      <div>
        <label
          htmlFor="example-notify-members"
          className="mb-1.5 block text-xs font-medium text-fg-muted"
        >
          通知成员
        </label>
        <MultiSelect
          id="example-notify-members"
          options={MEMBERS}
          value={selected}
          onValueChange={setSelected}
          placeholder="搜索并选择成员"
          searchable
          maxPreview={2}
          overflowUnit="人"
        />
        <p className="mt-1.5 text-xs text-fg-muted">
          展开后输入姓名或职能搜索，按 ↑/↓ 切换、Enter 勾选，可连续选择。
        </p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-fg-muted">已选成员</p>
          <span className="font-mono text-xs text-fg-subtle">{selectedMembers.length} 人</span>
        </div>
        {selectedMembers.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-live="polite">
            {selectedMembers.map((member) => (
              <li
                key={member.value}
                className="max-w-full rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent wrap-anywhere"
              >
                {member.label}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-fg-muted" aria-live="polite">
            尚未选择通知成员
          </p>
        )}
      </div>
    </div>
  )
}
