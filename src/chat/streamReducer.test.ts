import { describe, expect, it } from 'vitest'
import {
  createChatStreamReducer,
  type ChatStreamEvent,
  type ChatStreamMap,
  type ChatStreamState,
  type ToolCallStatus,
} from './streamReducer'

const reducer = createChatStreamReducer<Record<string, unknown>, Record<string, unknown>>()

const delta = (
  conversationId: string,
  kind: 'text' | 'reasoning',
  value: string,
  messageId?: string,
): ChatStreamEvent<Record<string, unknown>, Record<string, unknown>> => ({
  type: 'delta',
  conversationId,
  kind,
  delta: value,
  ...(messageId !== undefined ? { messageId } : {}),
})

function tool(
  conversationId: string,
  phase: 'input-start',
  toolCallId: string,
  toolName: string,
  input?: Record<string, unknown>,
): ChatStreamEvent<Record<string, unknown>, Record<string, unknown>>
function tool(
  conversationId: string,
  phase: 'input-delta',
  toolCallId: string,
  value: string,
): ChatStreamEvent<Record<string, unknown>, Record<string, unknown>>
function tool(
  conversationId: string,
  phase: 'input-end' | 'output' | 'error' | 'approval',
  toolCallId: string,
  payload?: unknown,
): ChatStreamEvent<Record<string, unknown>, Record<string, unknown>>
function tool(
  conversationId: string,
  phase: string,
  toolCallId: string,
  arg?: unknown,
  extra?: unknown,
): ChatStreamEvent<Record<string, unknown>, Record<string, unknown>> {
  switch (phase) {
    case 'input-start':
      return {
        type: 'tool',
        conversationId,
        phase: 'input-start',
        toolCallId,
        toolName: String(arg),
        ...(extra !== undefined ? { input: extra as Record<string, unknown> } : {}),
      }
    case 'input-delta':
      return { type: 'tool', conversationId, phase: 'input-delta', toolCallId, delta: String(arg) }
    case 'input-end':
      return {
        type: 'tool',
        conversationId,
        phase: 'input-end',
        toolCallId,
        ...(arg !== undefined ? { input: arg as Record<string, unknown> } : {}),
      }
    case 'output':
      return {
        type: 'tool',
        conversationId,
        phase: 'output',
        toolCallId,
        ...(arg !== undefined ? { output: arg as Record<string, unknown> } : {}),
      }
    case 'error':
      return {
        type: 'tool',
        conversationId,
        phase: 'error',
        toolCallId,
        ...(arg !== undefined ? { errorText: String(arg) } : {}),
      }
    case 'approval':
      return {
        type: 'tool',
        conversationId,
        phase: 'approval',
        toolCallId,
        ...(arg !== undefined ? { approved: arg as boolean } : {}),
      }
    default:
      throw new Error(`unknown phase: ${phase}`)
  }
}

type Event = ChatStreamEvent<Record<string, unknown>, Record<string, unknown>>
const done = (conversationId: string): Extract<Event, { type: 'done' }> => ({
  type: 'done',
  conversationId,
})
const error = (conversationId: string, message: string): Extract<Event, { type: 'error' }> => ({
  type: 'error',
  conversationId,
  error: message,
})

/** tool 事件对未知 cid 不改 map，测试从空桶起步 */
const seed = (conversationId = 'c1'): ChatStreamMap<Record<string, unknown>, Record<string, unknown>> => ({
  [conversationId]: { status: 'streaming', parts: [], pending: [], seq: 0 },
})

function textOf(state: ChatStreamState<Record<string, unknown>, Record<string, unknown>>) {
  return state.parts
    .filter((part): part is Extract<typeof part, { type: 'text' | 'reasoning' }> =>
      part.type === 'text' || part.type === 'reasoning',
    )
    .map((part) => ({ type: part.type, text: part.text, id: part.id }))
}

function toolOf(state: ChatStreamState<Record<string, unknown>, Record<string, unknown>>) {
  return state.parts.filter(
    (part): part is Extract<typeof part, { type: 'tool' }> => part.type === 'tool',
  )
}

describe('delta 与 flushDue', () => {
  it('未知 cid 自动建桶，增量只进 pending，messageId 原样存桶', () => {
    const map = reducer.reduce({}, delta('c1', 'text', '你好', 'm1'))
    expect(map.c1).toEqual({
      messageId: 'm1',
      status: 'streaming',
      parts: [],
      pending: [{ kind: 'text', delta: '你好' }],
      seq: 0,
    })
  })

  it('同 cid 累计 pending，原 map 与原桶不被修改', () => {
    const initial: ChatStreamMap<Record<string, unknown>, Record<string, unknown>> = {}
    const first = reducer.reduce(initial, delta('c1', 'text', 'a'))
    const second = reducer.reduce(first, delta('c1', 'reasoning', 'b'))
    expect(first.c1.pending).toEqual([{ kind: 'text', delta: 'a' }])
    expect(initial).toEqual({})
    expect(second.c1.pending).toEqual([
      { kind: 'text', delta: 'a' },
      { kind: 'reasoning', delta: 'b' },
    ])
  })

  it('后续 delta 不带 messageId 时不清空已存值', () => {
    let map = reducer.reduce({}, delta('c1', 'text', 'a', 'm1'))
    map = reducer.reduce(map, delta('c1', 'text', 'b'))
    expect(map.c1.messageId).toBe('m1')
  })

  it('flushDue 按到达顺序建 part，末尾同类型追加，异类交错新开 part', () => {
    let map = reducer.reduce({}, delta('c1', 'text', 'A'))
    map = reducer.reduce(map, delta('c1', 'text', 'B'))
    map = reducer.reduce(map, delta('c1', 'reasoning', 'R'))
    map = reducer.reduce(map, delta('c1', 'text', 'C'))
    const flushed = reducer.flushDue(map, ['c1'])
    expect(textOf(flushed.c1)).toEqual([
      { type: 'text', text: 'AB', id: 'p1' },
      { type: 'reasoning', text: 'R', id: 'p2' },
      { type: 'text', text: 'C', id: 'p3' },
    ])
    expect(flushed.c1.pending).toEqual([])
    expect(flushed.c1.seq).toBe(3)
    // 再次 flush 追加到末尾同类型 part，不串回更早的 text part
    const withMore = reducer.reduce(flushed, delta('c1', 'text', 'D'))
    const flushed2 = reducer.flushDue(withMore, ['c1'])
    expect(textOf(flushed2.c1)).toEqual([
      { type: 'text', text: 'AB', id: 'p1' },
      { type: 'reasoning', text: 'R', id: 'p2' },
      { type: 'text', text: 'CD', id: 'p3' },
    ])
    expect(flushed2.c1.parts[0]).toBe(flushed.c1.parts[0])
    expect(flushed2.c1.parts[1]).toBe(flushed.c1.parts[1])
  })

  it('flushDue 只处理传入会话，pending 为空或 cid 不存在时返回原引用', () => {
    let map = reducer.reduce({}, delta('c1', 'text', 'A'))
    map = reducer.reduce(map, delta('c2', 'text', 'B'))
    const next = reducer.flushDue(map, ['c1'])
    expect(next.c1.pending).toEqual([])
    expect(next.c2).toBe(map.c2)
    expect(map.c1.pending).toEqual([{ kind: 'text', delta: 'A' }])
    expect(reducer.flushDue(next, ['c1', 'missing'])).toBe(next)
  })
})

describe('tool 事件与 6 态 ToolCallStatus', () => {
  it('input-start 建 input-streaming part，重复 input-start 幂等', () => {
    let map = seed()
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search', { q: 'a' }))
    expect(toolOf(map.c1)).toEqual([
      {
        id: 'p1',
        type: 'tool',
        toolCallId: 't1',
        toolName: 'search',
        status: 'input-streaming',
        inputText: '',
        input: { q: 'a' },
      },
    ])
    const snapshot = map.c1
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search'))
    expect(map.c1).toBe(snapshot)
    expect(map).not.toBe(snapshot)
  })

  it('input-delta 只累加原始 inputText，不在半截 JSON 上解析', () => {
    let map = seed()
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search'))
    map = reducer.reduce(map, tool('c1', 'input-delta', 't1', '{"q":'))
    map = reducer.reduce(map, tool('c1', 'input-delta', 't1', '"non"}'))
    expect(toolOf(map.c1)[0].inputText).toBe('{"q":"non"}')
    expect(toolOf(map.c1)[0].input).toBeUndefined()
    expect(toolOf(map.c1)[0].status).toBe('input-streaming')
  })

  it('input-end 置 running 并落定 input（解析失败时留出 undefined 不抛错）', () => {
    let map = seed()
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search'))
    map = reducer.reduce(map, tool('c1', 'input-delta', 't1', '{"q":1}'))
    map = reducer.reduce(map, tool('c1', 'input-end', 't1'))
    expect(toolOf(map.c1)[0].status).toBe('running')
    expect(toolOf(map.c1)[0].input).toEqual({ q: 1 })

    let bad = seed()
    bad = reducer.reduce(bad, tool('c1', 'input-start', 't2', 'search'))
    bad = reducer.reduce(bad, tool('c1', 'input-delta', 't2', '{bad'))
    bad = reducer.reduce(bad, tool('c1', 'input-end', 't2'))
    expect(toolOf(bad.c1)[0].status).toBe('running')
    expect(toolOf(bad.c1)[0].input).toBeUndefined()
  })

  it('output / error / approval 三态按事件映射到对应 ToolCallStatus', () => {
    let map = seed()
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search'))
    map = reducer.reduce(map, tool('c1', 'output', 't1', { count: 3 }))
    expect(toolOf(map.c1)[0].status).toBe('done')
    expect(toolOf(map.c1)[0].output).toEqual({ count: 3 })

    map = reducer.reduce(map, tool('c1', 'input-start', 't2', 'delete'))
    map = reducer.reduce(map, tool('c1', 'approval', 't2'))
    expect(toolOf(map.c1)[1].status).toBe('approval-requested')
    map = reducer.reduce(map, tool('c1', 'approval', 't2', false))
    expect(toolOf(map.c1)[1].status).toBe('denied')

    map = reducer.reduce(map, tool('c1', 'input-start', 't3', 'write'))
    map = reducer.reduce(map, tool('c1', 'approval', 't3', true))
    expect(toolOf(map.c1)[2].status).toBe('running')
    map = reducer.reduce(map, tool('c1', 'error', 't3', '超时'))
    expect(toolOf(map.c1)[2].status).toBe('error')
    expect(toolOf(map.c1)[2].errorText).toBe('超时')
    const statuses: ToolCallStatus[] = toolOf(map.c1).map((part) => part.status)
    expect(statuses).toEqual(['done', 'denied', 'error'])
  })

  it('未命中 toolCallId 的后续事件防御追加，未知 cid 返回原 map 引用', () => {
    let map = seed()
    map = reducer.reduce(map, tool('c1', 'input-delta', 't9', '{"q":1}'))
    expect(toolOf(map.c1)).toHaveLength(1)
    expect(toolOf(map.c1)[0].status).toBe('input-streaming')
    expect(toolOf(map.c1)[0].inputText).toBe('{"q":1}')

    map = reducer.reduce(map, tool('c1', 'output', 't8', { ok: true }))
    expect(toolOf(map.c1)[1].status).toBe('done')
    expect(toolOf(map.c1)[1].output).toEqual({ ok: true })

    const empty: ChatStreamMap<Record<string, unknown>, Record<string, unknown>> = {}
    expect(reducer.reduce(empty, tool('missing', 'input-start', 't1', 'x'))).toBe(empty)
  })

  it('tool 事件携带 messageId 时原样存桶，只更新目标 part 保留其他 part 引用', () => {
    let map = seed()
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search', undefined))
    map = { ...map, c1: { ...map.c1, messageId: undefined } }
    map = reducer.reduce(map, {
      type: 'tool',
      conversationId: 'c1',
      phase: 'approval',
      toolCallId: 't1',
      approved: true,
      messageId: 'mocked-id',
    } as ChatStreamEvent<Record<string, unknown>, Record<string, unknown>>)
    expect(map.c1.messageId).toBe('mocked-id')
    const firstPart = map.c1.parts[0]

    map = reducer.reduce(map, tool('c1', 'output', 't1'))
    expect(map.c1.parts[0]).not.toBe(firstPart)
    const donePart = map.c1.parts[0]
    map = reducer.reduce(map, tool('c1', 'input-start', 't2', 'fetch'))
    expect(map.c1.parts[0]).toBe(donePart)
    expect(toolOf(map.c1)[0].status).toBe('done')
    expect(toolOf(map.c1)[1].status).toBe('input-streaming')
  })
})

describe('flush-before-structural-event 与有序 parts', () => {
  it('pending 文本在 tool 事件前先 flush，顺序不会被颠倒', () => {
    let map = reducer.reduce({}, delta('c1', 'text', '正在搜索…'))
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search'))
    map = reducer.reduce(map, tool('c1', 'output', 't1', { ok: true }))
    map = reducer.reduce(map, delta('c1', 'text', '结论如下'))
    const beforeDone = map.c1
    map = reducer.reduce(map, done('c1'))
    expect(map.c1).toBeUndefined()
    const snapshot = reducer.finalize(beforeDone, done('c1'))
    expect(snapshot.parts.map((part) => part.type)).toEqual(['text', 'tool', 'text'])
    expect(textOf(snapshot)).toEqual([
      { type: 'text', text: '正在搜索…', id: 'p1' },
      { type: 'text', text: '结论如下', id: 'p3' },
    ])
  })

  it('先思考 → 再工具 → 再正文的交错顺序完整保留', () => {
    let map = reducer.reduce({}, delta('c1', 'reasoning', '先查资料'))
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'search'))
    map = reducer.reduce(map, delta('c1', 'reasoning', '再核对'))
    map = reducer.flushDue(map, ['c1'])
    map = reducer.reduce(map, delta('c1', 'text', '答案'))
    const finalState = reducer.finalize(map.c1, done('c1'))
    expect(textOf(finalState)).toEqual([
      { type: 'reasoning', text: '先查资料', id: 'p1' },
      { type: 'reasoning', text: '再核对', id: 'p3' },
      { type: 'text', text: '答案', id: 'p4' },
    ])
    expect(finalState.parts.map((part) => part.type)).toEqual([
      'reasoning',
      'tool',
      'reasoning',
      'text',
    ])
  })
})

describe('done / error / finalize 终态', () => {
  it('finalize 冲刷 pending、未终结工具标 error「已中断」，保留终态工具', () => {
    let map = reducer.reduce({}, delta('c1', 'text', '片段'))
    map = reducer.reduce(map, tool('c1', 'input-start', 't1', 'streaming'))
    map = reducer.reduce(map, tool('c1', 'input-start', 't2', 'running'))
    map = reducer.reduce(map, tool('c1', 'approval', 't2', true))
    map = reducer.reduce(map, tool('c1', 'input-start', 't3', 'approval'))
    map = reducer.reduce(map, tool('c1', 'input-start', 't4', 'done'))
    map = reducer.reduce(map, tool('c1', 'output', 't4'))
    const finalState = reducer.finalize(map.c1, done('c1'))
    expect(finalState.status).toBe('done')
    expect(finalState.pending).toEqual([])
    expect(textOf(finalState)).toEqual([{ type: 'text', text: '片段', id: 'p1' }])
    expect(toolOf(finalState).map((part) => part.status)).toEqual([
      'error',
      'error',
      'error',
      'done',
    ])
    expect(toolOf(finalState).slice(0, 3).map((part) => part.errorText)).toEqual([
      '已中断',
      '已中断',
      '已中断',
    ])
    expect(finalState.parts[4]).toBe(map.c1.parts[4])
  })

  it('done 不做全量 content 覆盖；error 写入 errorText 且保留已流出 parts', () => {
    let map = reducer.reduce({}, delta('c1', 'reasoning', '斜杠'))
    map = reducer.reduce(map, delta('c1', 'text', '第一段'))
    map = reducer.flushDue(map, ['c1'])
    map = reducer.reduce(map, delta('c1', 'text', '第二段'))
    const beforeDone = map.c1
    const doneState = reducer.finalize(beforeDone, done('c1'))
    expect(textOf(doneState)).toEqual([
      { type: 'reasoning', text: '斜杠', id: 'p1' },
      { type: 'text', text: '第一段第二段', id: 'p2' },
    ])
    const errorState = reducer.finalize(beforeDone, error('c1', '网络断开'))
    expect(errorState.status).toBe('error')
    expect(errorState.errorText).toBe('网络断开')
    expect(textOf(errorState)).toEqual(textOf(doneState))
  })

  it('reduce 在 done / error 时删桶，其他桶保持原引用；未知 cid 返回原引用', () => {
    let map = reducer.reduce({}, delta('c1', 'text', 'A'))
    map = reducer.reduce(map, delta('c2', 'text', 'B'))
    const c2 = map.c2
    const afterDone = reducer.reduce(map, done('c1'))
    expect(afterDone.c1).toBeUndefined()
    expect(afterDone.c2).toBe(c2)
    const afterError = reducer.reduce(afterDone, error('c2', 'boom'))
    expect(afterError.c2).toBeUndefined()
    const empty: ChatStreamMap<Record<string, unknown>, Record<string, unknown>> = {}
    expect(reducer.reduce(empty, done('missing'))).toBe(empty)
    expect(reducer.reduce(empty, error('missing', 'x'))).toBe(empty)
  })

  it('finalize 无变化时返回原引用', () => {
    let map = reducer.reduce({}, delta('c1', 'text', 'A'))
    map = reducer.flushDue(map, ['c1'])
    const alreadyDone = reducer.finalize(map.c1, done('c1'))
    expect(reducer.finalize(alreadyDone, done('c1'))).toBe(alreadyDone)
    const alreadyError = reducer.finalize(map.c1, error('c1', 'boom'))
    expect(reducer.finalize(alreadyError, error('c1', 'boom'))).toBe(alreadyError)
  })
})

describe('纯函数确定性与不可变性', () => {
  it('相同事件序列重放两次深比较完全相等（part id 确定、无时钟/随机数）', () => {
    const events: ChatStreamEvent<Record<string, unknown>, Record<string, unknown>>[] = [
      delta('c1', 'reasoning', 'R'),
      delta('c1', 'text', 'T'),
      tool('c1', 'input-start', 't1', 'search'),
      tool('c1', 'input-delta', 't1', '{"q":1}'),
      tool('c1', 'input-end', 't1'),
      tool('c1', 'output', 't1', { hits: 2 }),
      delta('c1', 'text', '结尾'),
      done('c1'),
    ]
    const run = () => {
      const r = createChatStreamReducer<Record<string, unknown>, Record<string, unknown>>()
      let map: ChatStreamMap<Record<string, unknown>, Record<string, unknown>> = {}
      const snapshots: unknown[] = []
      let lastBucket: ChatStreamState<Record<string, unknown>, Record<string, unknown>> | undefined
      for (const event of events) {
        map = r.reduce(map, event)
        snapshots.push(map)
        if (map.c1) lastBucket = map.c1
      }
      return { snapshots, finalState: r.finalize(lastBucket!, done('c1')) }
    }
    expect(run()).toEqual(run())
  })

  it('未改动桶与 part 保持原引用，旧 map 完全不被 mutate', () => {
    let map = reducer.reduce({}, delta('c1', 'text', 'A'))
    map = reducer.flushDue(map, ['c1'])
    map = reducer.reduce(map, delta('c2', 'text', 'B'))
    const c1 = map.c1
    const p1 = c1.parts[0]
    const next = reducer.flushDue(map, ['c2'])
    expect(next.c1).toBe(c1)
    expect(next.c1.parts[0]).toBe(p1)
    expect(map.c2.pending).toEqual([{ kind: 'text', delta: 'B' }])
    expect(next.c2.pending).toEqual([])
    expect(c1.parts[0]).toBe(p1)
  })
})
