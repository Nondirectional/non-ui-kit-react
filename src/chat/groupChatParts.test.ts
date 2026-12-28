import { describe, expect, it } from 'vitest'
import { groupChatParts } from './groupChatParts'
import type { ChatPart, ToolCallStatus, ToolPart } from './streamReducer'

const text = (id: string, value: string): ChatPart => ({ id, type: 'text', text: value })
const reasoning = (id: string, value: string): ChatPart => ({ id, type: 'reasoning', text: value })
const tool = (id: string, status: ToolCallStatus): ToolPart => ({
  id,
  type: 'tool',
  toolCallId: `call-${id}`,
  toolName: 'search',
  status,
  inputText: '',
})

describe('groupChatParts', () => {
  it('空数组返回空数组', () => {
    expect(groupChatParts([])).toEqual([])
  })

  it('单条 text / reasoning / tool 各自成组', () => {
    expect(groupChatParts([text('p1', 'A')])).toEqual([{ type: 'part', part: text('p1', 'A') }])
    expect(groupChatParts([reasoning('p1', 'R')])).toEqual([
      { type: 'group-reasoning', parts: [reasoning('p1', 'R')] },
    ])
    expect(groupChatParts([tool('p1', 'running')])).toEqual([
      { type: 'group-tool', parts: [tool('p1', 'running')], active: true, hasError: false },
    ])
  })

  it('连续相邻 reasoning 与 tool 分别合并，text 单条成组', () => {
    const parts: ChatPart[] = [
      reasoning('p1', 'R1'),
      reasoning('p2', 'R2'),
      tool('p3', 'done'),
      tool('p4', 'done'),
      text('p5', '正文'),
    ]
    const groups = groupChatParts(parts)
    expect(groups.map((group) => group.type)).toEqual([
      'group-reasoning',
      'group-tool',
      'part',
    ])
    expect(groups[0]).toEqual({
      type: 'group-reasoning',
      parts: [reasoning('p1', 'R1'), reasoning('p2', 'R2')],
    })
    expect(groups[1]).toEqual({
      type: 'group-tool',
      parts: [tool('p3', 'done'), tool('p4', 'done')],
      active: false,
      hasError: false,
    })
    expect(groups[2]).toEqual({ type: 'part', part: text('p5', '正文') })
  })

  it('被 text 隔开的同类项不合并', () => {
    const groups = groupChatParts([reasoning('p1', 'R1'), text('p2', 'T'), reasoning('p3', 'R2')])
    expect(groups).toEqual([
      { type: 'group-reasoning', parts: [reasoning('p1', 'R1')] },
      { type: 'part', part: text('p2', 'T') },
      { type: 'group-reasoning', parts: [reasoning('p3', 'R2')] },
    ])
  })

  it('reasoning → tool → reasoning 三组分离，不跨类型合并', () => {
    const groups = groupChatParts([
      reasoning('p1', 'R1'),
      tool('p2', 'done'),
      reasoning('p3', 'R2'),
    ])
    expect(groups.map((group) => group.type)).toEqual([
      'group-reasoning',
      'group-tool',
      'group-reasoning',
    ])
  })

  it('active 汇总：input-streaming / running / approval-requested 均计 active；denied 与 done 不计', () => {
    for (const status of ['input-streaming', 'running', 'approval-requested'] as const) {
      const groups = groupChatParts([tool('p1', 'done'), tool('p2', status)])
      expect(groups[0]).toMatchObject({ type: 'group-tool', active: true, hasError: false })
    }
    expect(groupChatParts([tool('p1', 'done'), tool('p2', 'denied')])[0]).toMatchObject({
      active: false,
      hasError: false,
    })
  })

  it('hasError 汇总：组内任一 error 即为 true', () => {
    const groups = groupChatParts([tool('p1', 'done'), tool('p2', 'error')])
    expect(groups[0]).toMatchObject({ active: false, hasError: true })
  })

  it('不修改输入数组与 part 对象引用', () => {
    const parts: ChatPart[] = [reasoning('p1', 'R'), tool('p2', 'running')]
    const snapshot = [...parts]
    const groups = groupChatParts(parts)
    expect(parts).toEqual(snapshot)
    expect(groups[0]).toMatchObject({ type: 'group-reasoning' })
    if (groups[0].type === 'group-reasoning') expect(groups[0].parts[0]).toBe(parts[0])
    if (groups[1].type === 'group-tool') expect(groups[1].parts[0]).toBe(parts[1])
  })
})
