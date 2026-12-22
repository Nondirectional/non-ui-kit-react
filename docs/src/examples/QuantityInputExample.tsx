import { useState } from 'react'
import { QuantityInput } from '@non/ui'

export default function QuantityInputExample() {
  const [quantity, setQuantity] = useState('2.5000')

  return (
    <div className="w-full space-y-4">
      <div>
        <label
          htmlFor="example-bean-quantity"
          className="mb-1.5 block text-xs font-medium text-fg-muted"
        >
          本次领用（kg）
        </label>
        <QuantityInput
          id="example-bean-quantity"
          value={quantity}
          onChange={setQuantity}
          precision={4}
          placeholder="0.0000"
        />
        <p className="mt-1.5 text-xs text-fg-muted">
          按 Enter 或移出输入框后，自动归一为四位小数，不支持负数。
        </p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">当前领用数量</p>
        <p
          className="mt-2 wrap-anywhere font-mono text-lg font-semibold text-fg"
          role="status"
          aria-live="polite"
        >
          {quantity ? `${quantity} kg` : '尚未填写'}
        </p>
      </div>
    </div>
  )
}
