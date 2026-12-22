import { useState } from 'react'
import { MoneyInput } from '@non/ui'

export default function MoneyInputExample() {
  const [price, setPrice] = useState('32.50')

  return (
    <div className="w-full space-y-4">
      <div>
        <label
          htmlFor="example-cup-price"
          className="mb-1.5 block text-xs font-medium text-fg-muted"
        >
          单杯售价
        </label>
        <MoneyInput
          id="example-cup-price"
          value={price}
          onChange={setPrice}
          precision={2}
          placeholder="0.00"
        />
        <p className="mt-1.5 text-xs text-fg-muted">
          按 Enter 或移出输入框后，金额会自动归一为两位小数。
        </p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">当前金额</p>
        <p
          className="mt-2 wrap-anywhere font-mono text-lg font-semibold text-fg"
          role="status"
          aria-live="polite"
        >
          {price ? `¥${price}` : '尚未填写'}
        </p>
      </div>
    </div>
  )
}
