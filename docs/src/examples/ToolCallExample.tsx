import { useState } from 'react'
import { ToolCall } from '@non/ui'

const demoInput = { query: '语义 token', limit: 3 }

export default function ToolCallExample() {
  const [controlledOpen, setControlledOpen] = useState(true)

  return (
    <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
      <div className="min-w-0 space-y-2 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">流式与执行中</p>
        <ToolCall
          toolName="search_docs"
          status="input-streaming"
          inputText={'{"query":"语义 tok'}
          summary="参数仍在拼接"
          defaultOpen
        />
        <ToolCall
          toolName="search_docs"
          status="running"
          input={demoInput}
          summary="语义 token"
        />
        <ToolCall
          toolName="delete_file"
          status="approval-requested"
          input={{ path: '/tmp/old-cache.log' }}
          summary="/tmp/old-cache.log"
        />
      </div>

      <div className="min-w-0 space-y-2 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">终态与自定义 body</p>
        <ToolCall
          toolName="search_docs"
          status="done"
          input={demoInput}
          output={{ hits: 3, top: 'tokens.md' }}
          summary="3 条命中"
          defaultOpen
        />
        <ToolCall
          toolName="delete_file"
          status="denied"
          input={{ path: '/tmp/old-cache.log' }}
          summary="用户拒绝"
        />
        <ToolCall
          toolName="fetch_metrics"
          status="error"
          errorText="上游服务超时，请稍后重试"
          summary="超时"
        />
        <ToolCall
          toolName="render_table"
          status="done"
          open={controlledOpen}
          onOpenChange={setControlledOpen}
          labels={{ statusLabels: { done: '渲染完成' } }}
        >
          <div className="rounded-md border border-border bg-surface-hover p-2 text-xs text-fg-muted">
            自定义结果区（受控展开：{controlledOpen ? '已展开' : '已收起'}）
          </div>
        </ToolCall>
      </div>
    </div>
  )
}
