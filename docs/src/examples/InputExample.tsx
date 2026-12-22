import { useState } from 'react'
import { Input } from '@non/ui'

export default function InputExample() {
  const [drinkName, setDrinkName] = useState('桂花冷萃')
  const displayName = drinkName.trim() || '未命名新品'

  return (
    <div className="w-full space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="example-drink-name"
            className="mb-1.5 block text-xs font-medium text-fg-muted"
          >
            新品名称
          </label>
          <Input
            id="example-drink-name"
            value={drinkName}
            maxLength={20}
            placeholder="例如：桂花冷萃"
            onChange={(event) => setDrinkName(event.target.value)}
          />
          <p className="mt-1.5 text-xs text-fg-muted">最多 20 个字，输入会实时同步到下方。</p>
        </div>

        <div>
          <label
            htmlFor="example-store-code"
            className="mb-1.5 block text-xs font-medium text-fg-muted"
          >
            门店编号
          </label>
          <Input id="example-store-code" value="SH-042" disabled />
          <p className="mt-1.5 text-xs text-fg-muted">由总部统一分配，当前为禁用状态。</p>
        </div>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-fg-muted">菜单展示预览</p>
          <span className="font-mono text-xs text-fg-subtle">{drinkName.length}/20</span>
        </div>
        <p className="mt-2 wrap-anywhere text-lg font-semibold text-fg">{displayName}</p>
        <p className="mt-1 text-xs text-fg-muted">
          输入状态：
          <span className="wrap-anywhere font-mono text-fg">{drinkName || '（空）'}</span>
        </p>
      </div>
    </div>
  )
}
