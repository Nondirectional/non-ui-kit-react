import { useState } from 'react'
import { RadioGroup, RadioGroupItem } from '@non/ui'

const FULFILLMENT_METHODS = [
  {
    value: 'pickup',
    label: '到店自取',
    description: '下单后约 10 分钟可取，免配送费。',
  },
  {
    value: 'delivery',
    label: '门店配送',
    description: '3 公里内约 40 分钟送达，配送费 ¥6。',
  },
  {
    value: 'express',
    label: '闪送加急',
    description: '约 20 分钟送达，按距离计费。',
  },
] as const

export default function RadioGroupExample() {
  const [method, setMethod] = useState('pickup')
  const selectedMethod =
    FULFILLMENT_METHODS.find((option) => option.value === method) ?? FULFILLMENT_METHODS[0]

  return (
    <div className="w-full space-y-4">
      <div>
        <p id="example-fulfillment-label" className="mb-1.5 text-xs font-medium text-fg-muted">
          取餐方式
        </p>
        <RadioGroup
          aria-labelledby="example-fulfillment-label"
          value={method}
          onValueChange={setMethod}
        >
          {FULFILLMENT_METHODS.map((option) => {
            const radioId = `example-fulfillment-${option.value}`
            const descriptionId = `${radioId}-description`
            return (
              <div
                key={option.value}
                className="flex items-start gap-3 rounded-md border border-border bg-bg p-3"
              >
                <RadioGroupItem
                  id={radioId}
                  value={option.value}
                  aria-describedby={descriptionId}
                  className="mt-0.5"
                />
                <div className="min-w-0">
                  <label htmlFor={radioId} className="cursor-pointer text-sm font-medium text-fg">
                    {option.label}
                  </label>
                  <p id={descriptionId} className="mt-0.5 text-xs leading-relaxed text-fg-muted">
                    {option.description}
                  </p>
                </div>
              </div>
            )
          })}
        </RadioGroup>
        <p className="mt-2 text-xs text-fg-subtle">可用方向键切换选项。</p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">当前选择</p>
        <p className="mt-1 text-sm font-semibold text-fg" role="status" aria-live="polite">
          {selectedMethod.label}
        </p>
        <p className="mt-1 text-xs text-fg-muted">{selectedMethod.description}</p>
      </div>
    </div>
  )
}
