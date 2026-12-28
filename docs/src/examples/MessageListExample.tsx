import { useState } from 'react'
import { Message, MessageList } from '@non/ui'

const INITIAL = [
  { id: 1, from: 'user' as const, text: '汇总一下本周门店库存异常。' },
  { id: 2, from: 'assistant' as const, text: '正在核对 12 家门店的出库与盘点记录…' },
  { id: 3, from: 'assistant' as const, text: '发现 3 家门店低于安全库存，已按缺口排序。' },
  { id: 4, from: 'user' as const, text: '把明细展开给我看。' },
  { id: 5, from: 'assistant' as const, text: 'SH-042 缺口 12 件，SH-108 缺口 8 件，SH-219 缺口 5 件。' },
  { id: 6, from: 'assistant' as const, text: '建议今天补货前先确认在途单号，避免重复下单。' },
]

export default function MessageListExample() {
  const [messages, setMessages] = useState(INITIAL)
  const [showEmpty, setShowEmpty] = useState(false)

  return (
    <div className="w-full min-w-0 space-y-2 rounded-md border border-border bg-bg p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setMessages((prev) => [
              ...prev,
              {
                id: prev.length + 1,
                from: 'assistant' as const,
                text: `新增消息 #${prev.length + 1}：滚动列表自动跟随到底部。`,
              },
            ])
          }
          className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          追加一条消息
        </button>
        <button
          type="button"
          onClick={() => setShowEmpty((v) => !v)}
          className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {showEmpty ? '恢复消息' : '切换空态'}
        </button>
        <span className="text-[11px] text-fg-subtle">向上滚动后会出现「回到底部」按钮</span>
      </div>

      <MessageList
        deps={[messages.length, showEmpty]}
        empty={<p className="py-8 text-center text-xs text-fg-muted">暂无消息</p>}
        className="h-56 rounded-md border border-border bg-surface"
      >
        {showEmpty
          ? null
          : messages.map((item) => (
              <Message key={item.id} from={item.from} header={item.from === 'user' ? '我' : '库存助手'}>
                {item.text}
              </Message>
            ))}
      </MessageList>
    </div>
  )
}
