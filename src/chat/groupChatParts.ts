import type { ChatPart, ReasoningPart, ToolPart } from './streamReducer'

/** 连续相邻同类 part 的分组结果；text 单条成组 */
export type ChatPartGroup<TInput = unknown, TOutput = unknown> =
  | { type: 'part'; part: ChatPart<TInput, TOutput> }
  | { type: 'group-reasoning'; parts: ReasoningPart[] }
  | {
      type: 'group-tool'
      parts: ToolPart<TInput, TOutput>[]
      /** 组内有任一 input-streaming / running / approval-requested 即为 true */
      active: boolean
      /** 组内有任一 error 即为 true */
      hasError: boolean
    }

const ACTIVE_TOOL_STATUSES = new Set(['input-streaming', 'running', 'approval-requested'])

/**
 * 把有序 ChatPart 按连续相邻同类分组（纯函数，零 React）：
 * - text 单条成组 `part`；
 * - 连续 reasoning 合并为 `group-reasoning`，连续 tool 合并为 `group-tool` 并汇总 active / hasError；
 * - 被 text 或其他类型隔开的同类项不合并；输入数组与 part 对象不被修改。
 */
export function groupChatParts<TInput = unknown, TOutput = unknown>(
  parts: readonly ChatPart<TInput, TOutput>[],
): ChatPartGroup<TInput, TOutput>[] {
  const groups: ChatPartGroup<TInput, TOutput>[] = []
  let index = 0
  while (index < parts.length) {
    const current = parts[index]
    if (current.type === 'text') {
      groups.push({ type: 'part', part: current })
      index += 1
      continue
    }

    const kind = current.type
    const collected: (ReasoningPart | ToolPart<TInput, TOutput>)[] = [current]
    index += 1
    while (index < parts.length && parts[index].type === kind) {
      collected.push(parts[index] as ReasoningPart | ToolPart<TInput, TOutput>)
      index += 1
    }

    if (kind === 'reasoning') {
      groups.push({ type: 'group-reasoning', parts: collected as ReasoningPart[] })
    } else {
      const tools = collected as ToolPart<TInput, TOutput>[]
      groups.push({
        type: 'group-tool',
        parts: tools,
        active: tools.some((part) => ACTIVE_TOOL_STATUSES.has(part.status)),
        hasError: tools.some((part) => part.status === 'error'),
      })
    }
  }
  return groups
}
