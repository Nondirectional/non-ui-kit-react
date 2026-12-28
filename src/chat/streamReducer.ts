/**
 * 工具调用生命周期状态（与 ToolCall / ApprovalCard 等 UI 组件共用同一联合类型）。
 * - input-streaming：参数片段仍在流入
 * - running：参数落定，等待执行 / 执行中
 * - approval-requested：等待人工审批
 * - denied：审批拒绝
 * - done：执行完成
 * - error：执行失败或被中断
 */
export type ToolCallStatus =
  | 'input-streaming'
  | 'running'
  | 'approval-requested'
  | 'denied'
  | 'done'
  | 'error'

export interface TextPart {
  id: string
  type: 'text'
  text: string
}

export interface ReasoningPart {
  id: string
  type: 'reasoning'
  text: string
}

export interface ToolPart<TInput = unknown, TOutput = unknown> {
  id: string
  type: 'tool'
  /** 工具调用 id：tool 事件靠它合并到同一条 part */
  toolCallId: string
  toolName: string
  status: ToolCallStatus
  /** 累积的原始参数片段，流式未结束时不做 JSON.parse */
  inputText: string
  input?: TInput
  output?: TOutput
  errorText?: string
}

/** 有序消息片段：text / reasoning / tool 按到达顺序交错，不再分桶 */
export type ChatPart<TInput = unknown, TOutput = unknown> =
  | TextPart
  | ReasoningPart
  | ToolPart<TInput, TOutput>

type ToolEventBody<TInput, TOutput> =
  | { phase: 'input-start'; toolCallId: string; toolName: string; input?: TInput }
  | { phase: 'input-delta'; toolCallId: string; delta: string }
  | { phase: 'input-end'; toolCallId: string; input?: TInput }
  | { phase: 'output'; toolCallId: string; output?: TOutput }
  | { phase: 'error'; toolCallId: string; errorText?: string }
  | { phase: 'approval'; toolCallId: string; approved?: boolean }

/**
 * 聊天流事件。delta 只进 pending（消费方按 50ms 调度 flushDue）；
 * 任何 tool / done / error 事件到达时先冲刷 pending 再改结构。
 */
export type ChatStreamEvent<TInput = unknown, TOutput = unknown> =
  | {
      type: 'delta'
      conversationId: string
      kind: 'text' | 'reasoning'
      delta: string
      messageId?: string
    }
  | ({
      type: 'tool'
      conversationId: string
      messageId?: string
    } & ToolEventBody<TInput, TOutput>)
  | {
      type: 'done'
      conversationId: string
      messageId?: string
    }
  | {
      type: 'error'
      conversationId: string
      error: string
      messageId?: string
    }

export interface ChatStreamState<TInput = unknown, TOutput = unknown> {
  /** 消费方关联消息列表用；reducer 不读它 */
  messageId?: string
  status: 'streaming' | 'done' | 'error'
  parts: ChatPart<TInput, TOutput>[]
  /** 待 flush 的增量；不参与渲染 */
  pending: { kind: 'text' | 'reasoning'; delta: string }[]
  /** 确定性 part id 计数器（纯函数禁时钟/随机数） */
  seq: number
  /** error 运行终态的错误文案 */
  errorText?: string
}

/** reducer 持有的全部状态：按 conversationId 分桶 */
export type ChatStreamMap<TInput, TOutput> = Record<string, ChatStreamState<TInput, TOutput>>

type TerminalEvent<TInput, TOutput> = Extract<
  ChatStreamEvent<TInput, TOutput>,
  { type: 'done' | 'error' }
>
type ToolEvent<TInput, TOutput> = Extract<ChatStreamEvent<TInput, TOutput>, { type: 'tool' }>

const ACTIVE_TOOL_STATUSES = new Set<ToolCallStatus>([
  'input-streaming',
  'running',
  'approval-requested',
])

function emptyState<TInput, TOutput>(): ChatStreamState<TInput, TOutput> {
  return { status: 'streaming', parts: [], pending: [], seq: 0 }
}

/** 事件携带 messageId 时原样存桶；缺省或同值时保持原引用 */
function storeMessageId<TInput, TOutput>(
  state: ChatStreamState<TInput, TOutput>,
  messageId: string | undefined,
): ChatStreamState<TInput, TOutput> {
  if (messageId === undefined || state.messageId === messageId) return state
  return { ...state, messageId }
}

/** 按到达顺序把 pending 合并进末尾同类型 part；末尾类型不同则新开 part */
function flushPending<TInput, TOutput>(
  state: ChatStreamState<TInput, TOutput>,
): ChatStreamState<TInput, TOutput> {
  if (state.pending.length === 0) return state
  let parts = state.parts
  let seq = state.seq
  for (const chunk of state.pending) {
    const last = parts[parts.length - 1]
    if (last && last.type === chunk.kind) {
      parts = [...parts.slice(0, -1), { ...last, text: last.text + chunk.delta }]
    } else {
      seq += 1
      parts = [...parts, { id: `p${seq}`, type: chunk.kind, text: chunk.delta }]
    }
  }
  return { ...state, parts, pending: [], seq }
}

/** 未终结工具统一标 error「已中断」；无变化时返回原数组引用 */
function finalizeActiveTools<TInput, TOutput>(
  parts: ChatPart<TInput, TOutput>[],
): ChatPart<TInput, TOutput>[] {
  if (!parts.some((part) => part.type === 'tool' && ACTIVE_TOOL_STATUSES.has(part.status))) {
    return parts
  }
  return parts.map((part) =>
    part.type === 'tool' && ACTIVE_TOOL_STATUSES.has(part.status)
      ? { ...part, status: 'error' as const, errorText: '已中断' }
      : part,
  )
}

/** 仅在 inputText 是完整 JSON 时解析；失败返回 undefined，不抛错 */
function tryParseInput<TInput>(inputText: string): TInput | undefined {
  if (!inputText.trim()) return undefined
  try {
    return JSON.parse(inputText) as TInput
  } catch {
    return undefined
  }
}

/** 应用一条 tool 事件；先 flush pending，再按 toolCallId 合并或防御追加 */
function applyToolEvent<TInput, TOutput>(
  state: ChatStreamState<TInput, TOutput>,
  event: ToolEvent<TInput, TOutput>,
): ChatStreamState<TInput, TOutput> {
  const flushed = flushPending(state)
  const parts = [...flushed.parts]
  let seq = flushed.seq
  let changed = false
  const index = parts.findIndex(
    (part) => part.type === 'tool' && part.toolCallId === event.toolCallId,
  )
  const existing = index === -1 ? undefined : (parts[index] as ToolPart<TInput, TOutput>)

  const append = (status: ToolCallStatus, init: Partial<ToolPart<TInput, TOutput>> = {}) => {
    changed = true
    seq += 1
    parts.push({
      id: `p${seq}`,
      type: 'tool',
      toolCallId: event.toolCallId,
      toolName: '',
      status,
      inputText: '',
      ...init,
    })
  }

  switch (event.phase) {
    case 'input-start':
      if (!existing) {
        append('input-streaming', {
          toolName: event.toolName,
          ...(event.input !== undefined ? { input: event.input } : {}),
        })
      }
      break
    case 'input-delta':
      if (event.delta === '') break
      if (!existing) append('input-streaming', { inputText: event.delta })
      else {
        changed = true
        parts[index] = { ...existing, inputText: existing.inputText + event.delta }
      }
      break
    case 'input-end': {
      const input =
        event.input !== undefined ? event.input : tryParseInput<TInput>(existing?.inputText ?? '')
      if (!existing) append('running', input !== undefined ? { input } : {})
      else {
        changed = true
        parts[index] = { ...existing, status: 'running', ...(input !== undefined ? { input } : {}) }
      }
      break
    }
    case 'output':
      if (!existing) append('done', event.output !== undefined ? { output: event.output } : {})
      else {
        changed = true
        parts[index] = {
          ...existing,
          status: 'done',
          ...(event.output !== undefined ? { output: event.output } : {}),
        }
      }
      break
    case 'error':
      if (!existing) append('error', event.errorText !== undefined ? { errorText: event.errorText } : {})
      else {
        changed = true
        parts[index] = {
          ...existing,
          status: 'error',
          ...(event.errorText !== undefined ? { errorText: event.errorText } : {}),
        }
      }
      break
    case 'approval': {
      const status: ToolCallStatus =
        event.approved === undefined
          ? 'approval-requested'
          : event.approved
            ? 'running'
            : 'denied'
      if (!existing) append(status)
      else {
        changed = true
        parts[index] = { ...existing, status }
      }
      break
    }
  }

  if (flushed === state && !changed) return state
  return { ...flushed, parts, seq }
}

/**
 * 聊天流式状态机（纯 reducer，零 React 零订阅）：消费方自接 store，
 * 并持有 50ms 批量 flush 的调度（定时器回调里调 flushDue）。所有函数不可变，
 * 无变化时返回原引用；不读时钟、随机数、网络或定时器。
 */
export function createChatStreamReducer<TInput = unknown, TOutput = unknown>(): {
  /** 应用一条事件；不可变，无变化时返回原引用 */
  reduce(
    map: ChatStreamMap<TInput, TOutput>,
    event: ChatStreamEvent<TInput, TOutput>,
  ): ChatStreamMap<TInput, TOutput>
  /** 把指定会话到期的 pending 按到达顺序并入 parts；消费方在定时器回调里调 */
  flushDue(
    map: ChatStreamMap<TInput, TOutput>,
    conversationIds: readonly string[],
  ): ChatStreamMap<TInput, TOutput>
  /** 终态：先 flush，把未终结工具标「已中断」，供消费方在删桶前取终态快照 */
  finalize(
    state: ChatStreamState<TInput, TOutput>,
    event: TerminalEvent<TInput, TOutput>,
  ): ChatStreamState<TInput, TOutput>
} {
  const finalize = (
    state: ChatStreamState<TInput, TOutput>,
    event: TerminalEvent<TInput, TOutput>,
  ): ChatStreamState<TInput, TOutput> => {
    const flushed = flushPending(state)
    const parts = finalizeActiveTools(flushed.parts)
    const status = event.type
    const errorText = event.type === 'error' ? event.error : undefined
    if (
      flushed === state &&
      parts === state.parts &&
      flushed.status === status &&
      flushed.errorText === errorText
    ) {
      return state
    }
    return { ...flushed, status, parts, ...(event.type === 'error' ? { errorText } : {}) }
  }

  return {
    finalize,

    reduce(map, event) {
      const { conversationId } = event

      if (event.type === 'delta') {
        const base = storeMessageId(
          map[conversationId] ?? emptyState<TInput, TOutput>(),
          event.messageId,
        )
        return {
          ...map,
          [conversationId]: {
            ...base,
            pending: [...base.pending, { kind: event.kind, delta: event.delta }],
          },
        }
      }

      const bucket = map[conversationId]
      if (!bucket) return map

      if (event.type === 'tool') {
        const withId = storeMessageId(bucket, event.messageId)
        const next = applyToolEvent(withId, event)
        if (next === bucket) return map
        return { ...map, [conversationId]: next }
      }

      const next = { ...map }
      delete next[conversationId]
      return next
    },

    flushDue(map, conversationIds) {
      let next: ChatStreamMap<TInput, TOutput> | undefined
      for (const conversationId of conversationIds) {
        const bucket = map[conversationId]
        if (!bucket || bucket.pending.length === 0) continue
        next ??= { ...map }
        next[conversationId] = flushPending(bucket)
      }
      return next ?? map
    },
  }
}
