import { useState } from 'react'
import { JsonView, SegmentedControl, SegmentedControlItem } from '@non/ui'

type PayloadKey = 'request' | 'response'

const PAYLOADS = {
  request: {
    label: '请求参数',
    tag: 'POST',
    value: {
      storeId: 'SH-042',
      date: '2026-12-22',
      sku: 'cold-brew-osmanthus',
      stock: 42,
    },
  },
  response: {
    label: '响应结果',
    tag: '200 OK',
    value: {
      ok: true,
      updated: 1,
      message: '库存已同步',
    },
  },
} as const

export default function JsonViewExample() {
  const [activeKey, setActiveKey] = useState<PayloadKey>('request')
  const payload = PAYLOADS[activeKey]

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-fg-muted">库存同步</p>
        <SegmentedControl
          value={activeKey}
          onValueChange={(value) =>
            setActiveKey(value === 'response' ? 'response' : 'request')
          }
          aria-label="选择 JSON 示例"
        >
          <SegmentedControlItem value="request">请求</SegmentedControlItem>
          <SegmentedControlItem value="response">响应</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <JsonView
        label={payload.label}
        tag={payload.tag}
        value={payload.value}
        maxHeight="12rem"
      />
    </div>
  )
}
