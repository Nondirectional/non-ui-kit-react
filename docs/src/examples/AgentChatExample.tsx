import { useEffect, useRef, useState } from 'react'
import {
  AgentSteps,
  ApprovalCard,
  ChatComposer,
  Markdown,
  Message,
  MessageList,
  Reasoning,
  Sources,
  ToolCall,
  createChatStreamReducer,
  groupChatParts,
  type AgentStepItem,
  type ChatPart,
  type ChatStreamEvent,
  type ChatStreamMap,
  type SourceItem,
} from '@non/ui'
import '@non/ui/markdown.css'
import 'highlight.js/styles/github-dark.css'

type Event = ChatStreamEvent<Record<string, unknown>, Record<string, unknown>>
type Part = ChatPart<Record<string, unknown>, Record<string, unknown>>

const CID = 'agent-chat-demo'
const reducer = createChatStreamReducer<Record<string, unknown>, Record<string, unknown>>()

const SCRIPT: Event[] = [
  { type: 'delta', conversationId: CID, kind: 'reasoning', delta: '先解析门店范围与时间窗口…' },
  { type: 'delta', conversationId: CID, kind: 'reasoning', delta: '再查询库存快照与在途补货单。' },
  { type: 'tool', conversationId: CID, phase: 'input-start', toolCallId: 't1', toolName: 'query_inventory' },
  { type: 'tool', conversationId: CID, phase: 'input-delta', toolCallId: 't1', delta: '{"store":"SH-042"}' },
  { type: 'tool', conversationId: CID, phase: 'input-end', toolCallId: 't1' },
  {
    type: 'tool',
    conversationId: CID,
    phase: 'output',
    toolCallId: 't1',
    output: { lowStock: 3, skus: ['SKU-1042', 'SKU-2088', 'SKU-3310'] },
  },
  { type: 'tool', conversationId: CID, phase: 'input-start', toolCallId: 't2', toolName: 'notify_ops' },
  { type: 'tool', conversationId: CID, phase: 'input-delta', toolCallId: 't2', delta: '{"channel":"ops","count":3}' },
  { type: 'tool', conversationId: CID, phase: 'input-end', toolCallId: 't2' },
  { type: 'tool', conversationId: CID, phase: 'approval', toolCallId: 't2' }, // 暂停等待人工审批
  { type: 'tool', conversationId: CID, phase: 'output', toolCallId: 't2', output: { sent: true } },
  { type: 'delta', conversationId: CID, kind: 'text', delta: '## SH-042 库存缺口汇总\n\n' },
  {
    type: 'delta',
    conversationId: CID,
    kind: 'text',
    delta: '本周共有 **3 个 SKU** 低于安全库存：\n\n| SKU | 缺口 |\n| --- | --- |\n| SKU-1042 | 12 件 |\n| SKU-2088 | 5 件 |\n| SKU-3310 | 8 件 |\n',
  },
  { type: 'done', conversationId: CID },
]

const INITIAL_STEPS: AgentStepItem[] = [
  { id: 's1', title: '解析门店与时间范围', description: 'SH-042 · 本周', status: 'pending' },
  { id: 's2', title: '查询库存快照', status: 'pending' },
  { id: 's3', title: '人工确认通知操作', status: 'pending' },
  { id: 's4', title: '生成缺口汇总', status: 'pending' },
]

const SOURCES: SourceItem[] = [
  {
    title: '库存安全阈值配置',
    url: 'https://www.example.com/docs/inventory-thresholds',
    snippet: '各门店按日均出库量计算 7 天安全库存。',
  },
  {
    title: '在途补货单查询规范',
    url: '/docs/replenishment',
    domain: 'docs.internal',
  },
]

function stepsForCursor(cursor: number, denied: boolean, awaitingApproval: boolean): AgentStepItem[] {
  const statusAt = (index: number): AgentStepItem['status'] => {
    if (cursor >= index + 1) return 'done'
    if (cursor === index) return 'active'
    return 'pending'
  }
  return [
    { ...INITIAL_STEPS[0], status: statusAt(0) },
    { ...INITIAL_STEPS[1], status: statusAt(2) },
    {
      ...INITIAL_STEPS[2],
      status:
        denied && cursor >= 10
          ? 'cancelled'
          : awaitingApproval
            ? 'active'
            : cursor >= 11
              ? 'done'
              : cursor >= 9
                ? 'active'
                : 'pending',
    },
    { ...INITIAL_STEPS[3], status: statusAt(11) },
  ]
}

export default function AgentChatExample() {
  const [input, setInput] = useState('')
  const [userPrompt, setUserPrompt] = useState('汇总 SH-042 门店本周的库存缺口，并通知运营群。')
  const [map, setMap] = useState<ChatStreamMap<Record<string, unknown>, Record<string, unknown>>>({})
  const [finalParts, setFinalParts] = useState<Part[]>([])
  const [streaming, setStreaming] = useState(false)
  const [awaitingApproval, setAwaitingApproval] = useState(false)
  const [cursor, setCursor] = useState(-1)
  const [denied, setDenied] = useState(false)
  const mapRef = useRef(map)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  useEffect(() => {
    if (!streaming || awaitingApproval || cursor < 0 || cursor >= SCRIPT.length) return
    timer.current = setTimeout(() => {
      const event = SCRIPT[cursor]
      if (event.type === 'tool' && event.phase === 'approval') {
        mapRef.current = reducer.reduce(mapRef.current, event)
        setMap(mapRef.current)
        setAwaitingApproval(true)
        setCursor((c) => c + 1)
        return
      }
      if (event.type === 'done' || event.type === 'error') {
        const bucket = mapRef.current[CID]
        if (bucket) setFinalParts(reducer.finalize(bucket, event).parts)
        mapRef.current = reducer.reduce(mapRef.current, event)
        setMap(mapRef.current)
        setStreaming(false)
        setCursor(SCRIPT.length)
        return
      }
      mapRef.current = reducer.reduce(mapRef.current, event)
      if (event.type === 'delta') {
        mapRef.current = reducer.flushDue(mapRef.current, [CID])
      }
      setMap(mapRef.current)
      setCursor((c) => c + 1)
    }, 360)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [streaming, awaitingApproval, cursor])

  const reset = (prompt?: string) => {
    if (prompt !== undefined) setUserPrompt(prompt)
    mapRef.current = {}
    setMap({})
    setFinalParts([])
    setAwaitingApproval(false)
    setDenied(false)
    setCursor(0)
    setStreaming(true)
  }

  const stop = () => {
    setStreaming(false)
    setAwaitingApproval(false)
    const bucket = mapRef.current[CID]
    if (bucket) setFinalParts(reducer.finalize(bucket, { type: 'error', conversationId: CID, error: '用户停止' }).parts)
    mapRef.current = {}
    setMap({})
  }

  const handleApproval = (approved: boolean) => {
    const event: Event = {
      type: 'tool',
      conversationId: CID,
      phase: 'approval',
      toolCallId: 't2',
      approved,
    }
    mapRef.current = reducer.reduce(mapRef.current, event)
    setMap(mapRef.current)
    setDenied(!approved)
    setAwaitingApproval(false)
    if (!approved) setCursor((c) => c + 1) // 跳过 t2 的 output 事件
  }

  const parts = streaming || awaitingApproval ? (map[CID]?.parts ?? []) : finalParts
  const groups = groupChatParts(parts)
  const steps = cursor < 0 ? INITIAL_STEPS : stepsForCursor(cursor, denied, awaitingApproval)
  const tokens = Math.min(98, 12 + cursor * 6)

  return (
    <div className="grid w-full min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="flex min-w-0 flex-col gap-3 rounded-md border border-border bg-bg p-4">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-fg-muted">全链路 Agent 聊天（真实 reducer + groupChatParts）</p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            重放示例
          </button>
        </div>

        <MessageList
          deps={[cursor, map, finalParts]}
          className="h-[26rem] rounded-md border border-border bg-surface"
        >
          <Message from="system">演示：思考 → 工具 → 人工审批 → 正文 → 引用；点击「重放示例」可复现。</Message>
          <Message from="user" header="我">
            {userPrompt}
          </Message>
          <Message from="assistant" header="库存助手">
            {parts.length === 0 && cursor < 0 ? (
              <p className="text-xs text-fg-muted">点击「重放示例」或在下方输入消息开始。</p>
            ) : (
              <div className="min-w-0 space-y-2">
                {groups.map((group, index) => {
                  const isLast = index === groups.length - 1
                  if (group.type === 'part') {
                    return (
                      <Markdown
                        key={group.part.id}
                        content={group.part.type === 'text' ? group.part.text : ''}
                        streaming={streaming && isLast}
                      />
                    )
                  }
                  if (group.type === 'group-reasoning') {
                    // 连续 reasoning 合并渲染时，isStreaming 取「该组处于末尾且流未结束」
                    return (
                      <Reasoning key={group.parts[0].id} isStreaming={streaming && isLast}>
                        <div className="whitespace-pre-wrap">
                          {group.parts.map((part) => part.text).join('\n')}
                        </div>
                      </Reasoning>
                    )
                  }
                  return (
                    <div key={group.parts[0].id} className="min-w-0 space-y-2">
                      {group.parts.map((part) =>
                        part.toolCallId === 't2' && part.status !== 'input-streaming' ? (
                          <ApprovalCard
                            key={part.id}
                            status={part.status === 'error' ? 'denied' : part.status}
                            title="发送运营群通知"
                            description="即将向运营群推送 3 条库存缺口提醒。"
                            command="notify --channel ops --count 3"
                            onApprove={part.status === 'approval-requested' ? () => handleApproval(true) : undefined}
                            onDeny={part.status === 'approval-requested' ? () => handleApproval(false) : undefined}
                          />
                        ) : (
                          <ToolCall
                            key={part.id}
                            toolName={part.toolName}
                            status={part.status}
                            input={part.input}
                            inputText={part.inputText}
                            output={part.output}
                            errorText={part.errorText}
                            summary={
                              part.status === 'input-streaming'
                                ? '参数生成中'
                                : part.toolCallId === 't2'
                                  ? '等待审批'
                                  : undefined
                            }
                          />
                        ),
                      )}
                    </div>
                  )
                })}
                {!streaming && !awaitingApproval && parts.length > 0 && <Sources sources={SOURCES} />}
              </div>
            )}
          </Message>
        </MessageList>

        <ChatComposer
          value={input}
          onValueChange={setInput}
          onSubmit={(text) => {
            setInput('')
            reset(text)
          }}
          busy={streaming || awaitingApproval}
          onStop={stop}
          placeholder="输入问题后按 Enter 模拟一次 Agent 流式回复"
          hint="Enter 发送 · Shift+Enter 换行 · 流式中可点停止"
          accessory={
            <span className="inline-block w-16 text-right text-[10px] tabular-nums text-fg-subtle">
              {tokens} tok
            </span>
          }
          accessoryWidth={64}
          textareaProps={{ 'aria-label': 'Agent 对话输入' }}
        />
      </div>

      <div className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">执行计划</p>
        <div className="mt-3">
          <AgentSteps items={steps} title="当前任务" />
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-fg-subtle">
          状态归消费方：reducer 持有有序 parts 与 pending，50ms flush、定时器与消息历史持久化由应用层负责；组件只消费 props。
        </p>
      </div>
    </div>
  )
}
