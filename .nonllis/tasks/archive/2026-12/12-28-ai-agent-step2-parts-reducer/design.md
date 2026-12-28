# Step 2 设计与切片

## 类型与模块划分

- `src/chat/streamReducer.ts`：纯状态机 + 契约类型（`ToolCallStatus`、`ChatPart` 联合、`ChatStreamState`、`ChatStreamMap`、`ChatStreamEvent`、`createChatStreamReducer`）。零 React import、零时钟/随机数/网络/定时器。
- `src/chat/groupChatParts.ts`：纯分组函数 `groupChatParts` + `ChatPartGroup` 类型；仅 `import type` 引用 `./streamReducer`，无运行时耦合。
- `src/chat/streamReducer.test.ts`、`src/chat/groupChatParts.test.ts`：按新契约重写/新增的 Vitest 单测。

## 状态与事件细节

```ts
export type ToolCallStatus =
  | 'input-streaming' | 'running' | 'approval-requested' | 'denied' | 'done' | 'error'

interface TextPart { id: string; type: 'text'; text: string }
interface ReasoningPart { id: string; type: 'reasoning'; text: string }
interface ToolPart<TInput, TOutput> {
  id: string; type: 'tool'
  toolCallId: string; toolName: string; status: ToolCallStatus
  inputText: string; input?: TInput; output?: TOutput; errorText?: string
}
export type ChatPart<TInput = unknown, TOutput = unknown> =
  | TextPart | ReasoningPart | ToolPart<TInput, TOutput>

export interface ChatStreamState<TInput = unknown, TOutput = unknown> {
  messageId?: string
  status: 'streaming' | 'done' | 'error'
  parts: ChatPart<TInput, TOutput>[]
  pending: { kind: 'text' | 'reasoning'; delta: string }[]
  seq: number
  errorText?: string
}
```

- `id` 由 `seq` 生成：`nextId(seq)` 返回 `` `p${seq + 1}` ``，同时 `seq + 1` 写入 state。每次新建 part 递增一次，保证确定性。
- `tool` 事件判别联合（公共字段 `type: 'tool'`、`conversationId`、`messageId?`）：
  - `phase: 'input-start'`：`toolCallId`、`toolName`、`input?`
  - `phase: 'input-delta'`：`toolCallId`、`delta: string`
  - `phase: 'input-end'`：`toolCallId`、`input?`
  - `phase: 'output'`：`toolCallId`、`output?`
  - `phase: 'error'`：`toolCallId`、`errorText?`
  - `phase: 'approval'`：`toolCallId`、`approved?: boolean`
- `flushPending`：从 `pending` 逐块按顺序消费；若 `parts` 末尾 part 类型等于块 `kind`，则 `{ ...last, text: last.text + delta }`（只替换末尾一个 part，其余 part 对象引用不变）；否则追加新 part；`pending: []`。若 `pending.length === 0` 返回原 state 引用。
- `flush-before-structural-event`：在 `reduce` 的 `tool` / `done` / `error` 分支先 `flushPending(bucket)`，再进行结构变更；`finalize` 内部也先 `flushPending` 以保证重复调用安全。
- `finalize`：flush → 把 `input-streaming`/`running`/`approval-requested` 工具标 `error` + `errorText: '已中断'`（其余工具 part 保持原引用）→ `status: event.type`；若 `event.type === 'error'` 写 `errorText: event.error`。全部无变化时返回原 state 引用。
- `reduce` 的 `done`/`error` 分支：`finalize(bucket, event)` 后 `{ ...map }` 并 `delete next[conversationId]`；其他桶引用不变。
- `input-end` 的 `input` 落定：`event.input !== undefined ? event.input : tryParse(inputText)`；解析失败时 `input` 保持 `undefined`，不抛错。

## `groupChatParts` 规则

- 顺序扫描 `parts`，把连续相邻 `reasoning` 归为 `group-reasoning`，连续相邻 `tool` 归为 `group-tool`，`text` 单条为 `part`。
- `group-tool.active = parts.some(p => p.status === 'input-streaming' || p.status === 'running' || p.status === 'approval-requested')`；`hasError = parts.some(p => p.status === 'error')`。`denied` 与 `done` 不计 active。
- 空数组返回 `[]`；不修改输入数组或 part 对象。

## 切片计划（每片独立可验证）

| 切片 | 范围 | 预计 | 验证命令 |
|---|---|---|---|
| P1 | 重写 `src/chat/streamReducer.ts` 类型与 reducer 实现 | ≤25 min | `pnpm typecheck` |
| P2 | 重写 `src/chat/streamReducer.test.ts`（delta/flush/tool/approval/终态/不可变/确定性） | ≤30 min | `pnpm exec vitest run src/chat/streamReducer.test.ts` |
| P3 | 新增 `src/chat/groupChatParts.ts` + 测试 | ≤20 min | `pnpm exec vitest run src/chat/groupChatParts.test.ts` |
| P4 | 五件套同步（`src/index.ts`、`llms.txt`、`README.md`、`CHANGELOG.md`、`agent-ui.md`） | ≤20 min | `pnpm exec vitest run src/test/llms.test.ts` |
| P5 | 全量验证 + 独立只读评审 + selective commit + close | ≤25 min | `pnpm typecheck && pnpm test && pnpm -C docs build` |

## 风险与边界

- 破坏性变更：`ToolInvocation`、`assistantMessageId`、`done.content`、`phase: 'start'|'end'|'error'` 全部移除；`CHANGELOG.md` 单列升级说明。S0 已核实 `docs/src`、`template/src` 无调用点，本包无其他活跃消费方。
- 纯函数确定性：测试中重放同一事件序列两次并 `toEqual`，防止误用时钟/随机数。
- 引用保持：测试断言无变化 map 返回原引用、未改动的桶与 part 保持原引用、旧 map 不被 mutate。
