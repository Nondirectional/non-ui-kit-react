# AI Agent 组件迭代 Step 2：有序 parts 流式状态机与 groupChatParts

## Goal
原地重写 `src/chat/streamReducer.ts`，把 `createChatStreamReducer` 从 `content`/`reasoning`/`tools` 平行三桶升级为有序 `parts` 模型 + 共享 6 态 `ToolCallStatus`；同任务新增纯分组函数 `groupChatParts`，同步导出、`llms.txt`、`README.md`、`CHANGELOG.md` 与 `.nonllis/spec/agent-ui.md` 契约锚点。不保留旧 API shim 或双轨 reducer。

## Requirements
- **统一工具状态类型**：在 `src/chat/streamReducer.ts` 定义并导出 `ToolCallStatus = 'input-streaming' | 'running' | 'approval-requested' | 'denied' | 'done' | 'error'`，后续 `ToolCall` / `ApprovalCard` 组件直接共用该类型，不写转换适配器。
- **有序 parts 状态**：`ChatPart<TInput, TOutput>` 判别联合 `text` / `reasoning` / `tool`，每条带确定性 `id`；`ChatStreamState` 含 `parts`、`pending`、`seq`、`status: 'streaming' | 'done' | 'error'`、可选 `messageId` 与 `errorText?`（error 终态的文案）；`assistantMessageId` 统一改名为 `messageId`。`chat/streamReducer.ts` 零 React import、零网络/定时器/存储，内部禁 `Date.now()` / `performance.now()` / `crypto.randomUUID()` / `Math.random()`，part ID 由 `seq` 单调递增生成。
- **事件契约**：
  - `delta`：`{ type: 'delta', conversationId, kind: 'text' | 'reasoning', delta, messageId? }`，只进 `pending`。
  - `tool`：判别联合 `phase` 为 `'input-start' | 'input-delta' | 'input-end' | 'output' | 'error' | 'approval'`；`input-start` 建 `'input-streaming'` part（同 `toolCallId` 已存在则幂等），`input-delta` 只累加原始 `inputText`（不做半截 `JSON.parse`），`input-end` 置 `'running'` 并落定 `input`（未传时对 `inputText` 做 `try/catch` 解析），`output` → `'done'`，`error` → `'error'`，`approval` 按 `approved` 为 `undefined`/`true`/`false` 映射 `'approval-requested'`/`'running'`/`'denied'`；未命中已有 `toolCallId` 的后续事件防御追加终态/当前态 part。
  - `done`：`{ type: 'done', conversationId, messageId? }`，**不再带全量 `content` 覆盖字段**；`error`：`{ type: 'error', conversationId, error, messageId? }`。
- **不变量**：
  - `flush-before-structural-event`：任何 tool 事件与运行 `done`/`error` 到达时，先把 `pending` 按到达顺序 flush 进 `parts`（末尾同类型 part 追加，末尾类型不同则新开 part），再做结构变更。
  - `flushDue(map, ids)` 按同一规则合并 pending；无 pending 或 cid 不存在时返回原 map 引用。
  - `finalize(state, event)` 先 flush pending，把仍处于 `input-streaming`/`running`/`approval-requested` 的工具标为 `error` 且写 `errorText: '已中断'`，设置 `status` 为 `done`/`error`（error 时写 `errorText`）；无变化时返回原引用。
  - `reduce(map, done|error)` 调 `finalize` 后从活跃 map 删除该 `conversationId` 桶；消费方如需终态快照须在删桶前调 `finalize`。`delta` 对未知 cid 自动建桶；`tool` 对未知 cid 返回原 map 引用。
  - 不可变性与引用保持：未变化桶/part 保持原引用，旧 map 不被 mutate；相同初始 map + 相同事件序列重放两次深比较完全相等。
- **纯分组函数 `groupChatParts`**（新建 `src/chat/groupChatParts.ts` + `groupChatParts.test.ts`）：把 `readonly ChatPart[]` 按**连续相邻**同类分组为 `ChatPartGroup`：`{ type: 'part', part }`（text 单条）、`{ type: 'group-reasoning', parts }`、`{ type: 'group-tool', parts, active, hasError }`（`active` = 组内有任一 `'input-streaming'`/`'running'`/`'approval-requested'`；`hasError` = 组内有 `'error'`）；被 text 或其他类型隔开的同类项不得合并；空数组返回 `[]`。
- **五件套同步**：`src/index.ts`（导出新函数与类型，删除 `ToolInvocation` 导出）、`llms.txt`（更新 reducer 条目、新增 `[groupChatParts](src/chat/groupChatParts.ts)`）、`README.md`（更新两条说明）、`CHANGELOG.md` `## Unreleased` 单列「破坏性变更 / 升级说明」、`.nonllis/spec/agent-ui.md` 把「S2 前现状 / S2 目标契约」两节切换为现行契约描述。仓库 `docs/src` 与 `template/src` 无 reducer 调用（S0 已核实），本任务无需改文档站示例。

## Acceptance Criteria
- [ ] `src/chat/streamReducer.test.ts` 按新契约完整重写，`src/chat/groupChatParts.test.ts` 覆盖空数组、单条、连续合并、隔断不合并、三类交错、`active`/`hasError` 汇总、终态 denied 不计 active；`llms.test.ts` 反向锁通过。
- [ ] `pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全部退出码 0。
- [ ] 独立只读评审通过（large 档强制），并 selective commit 仅提交本任务文件，不 push、不打 tag。

## Non-goals
- 不改 `ChatComposer`、`Markdown`、`useStickToBottom` 或任何 UI 组件；不新增 `ToolCall` / `Reasoning` / `ApprovalCard` 组件（后续 Step）。
- 不提供 `ToolInvocation`、`assistantMessageId` 或旧 3 态 `phase` 的兼容重导出；不写旧→新迁移垫片。
- 不引入重运行时依赖（zustand / rxjs / ai / zod 等），不引入定时器或网络调用。
