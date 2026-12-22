import { useEffect, useState } from 'react'
import { Badge, Button, Markdown } from '@non/ui'
import '@non/ui/markdown.css'
import 'highlight.js/styles/github-dark.css'

const STREAM_CHUNKS = [
  '## 本周发布摘要\n\n',
  '已合并 **3 项更新**，`pnpm typecheck` 与核心交互检查通过。\n\n',
  '| 模块 | 状态 |\n| --- | --- |\n| 日期排期 | 已完成 |\n| 聊天输入 | 验收中 |\n| 代码高亮 | 已完成 |\n\n',
  '- [x] 更新组件示例\n- [x] 检查 320px 窄屏布局\n- [ ] 补充发布说明\n\n',
  '> 发布前请确认明暗主题和键盘操作均可用。\n\n',
  "```tsx\nimport { Badge } from '@non/ui'\n\nexport function ReleaseTag() {\n  return <Badge variant=\"success\">可发布</Badge>\n}\n```",
]

export default function MarkdownExample() {
  const [visibleChunks, setVisibleChunks] = useState(STREAM_CHUNKS.length)
  const [streaming, setStreaming] = useState(false)

  useEffect(() => {
    if (!streaming) return

    const timer = window.setInterval(() => {
      setVisibleChunks((current) => Math.min(current + 1, STREAM_CHUNKS.length))
    }, 360)

    return () => window.clearInterval(timer)
  }, [streaming])

  useEffect(() => {
    if (streaming && visibleChunks >= STREAM_CHUNKS.length) {
      setStreaming(false)
    }
  }, [streaming, visibleChunks])

  const isComplete = visibleChunks >= STREAM_CHUNKS.length
  const content = STREAM_CHUNKS.slice(0, visibleChunks).join('')

  let actionLabel = '继续流式输出'
  let statusLabel = '已暂停'
  let statusVariant: 'neutral' | 'warning' | 'success' = 'neutral'

  if (streaming) {
    actionLabel = '暂停输出'
    statusLabel = '流式输出中'
    statusVariant = 'warning'
  } else if (isComplete) {
    actionLabel = '演示流式输出'
    statusLabel = '完整内容'
    statusVariant = 'success'
  }

  function toggleStreaming() {
    if (streaming) {
      setStreaming(false)
      return
    }

    if (isComplete) {
      setVisibleChunks(1)
    }
    setStreaming(true)
  }

  function showFullContent() {
    setVisibleChunks(STREAM_CHUNKS.length)
    setStreaming(false)
  }

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-fg">发布摘要</p>
          <p className="text-xs text-fg-muted">GFM 表格、任务列表、代码高亮与流式光标。</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge role="status" aria-live="polite" variant={statusVariant} dot>
            {statusLabel}
          </Badge>
          {!isComplete && (
            <Button type="button" size="sm" variant="ghost" onClick={showFullContent}>
              显示完整内容
            </Button>
          )}
          <Button type="button" size="sm" variant="secondary" onClick={toggleStreaming}>
            {actionLabel}
          </Button>
        </div>
      </div>

      <div className="min-w-0 rounded-md border border-border bg-bg p-3 sm:p-4">
        <Markdown content={content} streaming={streaming} />
      </div>
    </div>
  )
}
