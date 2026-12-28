import { useEffect, useState } from 'react'
import { Reasoning } from '@non/ui'

const STEPS = [
  '先解析用户问题中的门店范围与时间窗口…',
  '再核对库存快照与最近 7 天出库记录…',
  '最后汇总异常门店并按缺口排序。',
]

export default function ReasoningExample() {
  const [isStreaming, setIsStreaming] = useState(false)
  const [text, setText] = useState('')
  const [controlledOpen, setControlledOpen] = useState(false)
  const [controlledStreaming, setControlledStreaming] = useState(false)

  useEffect(() => {
    if (!isStreaming) return
    let step = 0
    const timer = setInterval(() => {
      step += 1
      setText(STEPS.slice(0, step).join('\n'))
      if (step >= STEPS.length) {
        clearInterval(timer)
        setIsStreaming(false)
      }
    }, 700)
    return () => clearInterval(timer)
  }, [isStreaming])

  return (
    <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
      <div className="min-w-0 space-y-2 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">自动展开 / 流结束后延迟收起</p>
        <button
          type="button"
          onClick={() => {
            setText('')
            setIsStreaming(true)
          }}
          className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {isStreaming ? '正在思考…' : '模拟一次流式思考'}
        </button>
        <Reasoning isStreaming={isStreaming} autoCloseDelay={1000}>
          <div className="whitespace-pre-wrap">{text || '点击上方按钮开始模拟思考流。'}</div>
        </Reasoning>
        <Reasoning duration={8} formatDuration={(s) => `${s} 秒`} variant="card">
          <p>外部传入 duration=8 秒，使用自定义耗时格式与 card 外壳；始终按 defaultOpen 收起。</p>
        </Reasoning>
      </div>

      <div className="min-w-0 space-y-2 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">受控展开（由调用方持有 open）</p>
        <button
          type="button"
          onClick={() => {
            const next = !controlledStreaming
            setControlledStreaming(next)
            setControlledOpen(next)
          }}
          className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {controlledStreaming ? '结束流式' : '开始流式（受控）'}
        </button>
        <Reasoning
          isStreaming={controlledStreaming}
          open={controlledOpen}
          onOpenChange={setControlledOpen}
          labels={{ streaming: '模型推理中…', idle: '推理记录' }}
        >
          <p>受控模式下组件只发出 onOpenChange 请求，展开与收起完全由父组件回写 open 决定。</p>
        </Reasoning>
      </div>
    </div>
  )
}
