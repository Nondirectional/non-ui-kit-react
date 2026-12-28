---
applies-to:
  - 'src/components/ui/Markdown*'
  - 'src/components/ui/ChatComposer*'
  - 'src/components/ui/Sources*'
  - 'src/chat/**'
  - 'src/utils/url*'
  - 'src/hooks/useStickToBottom*'
---

# AI Agent 与聊天组件契约

本文件约束 AI Agent / 聊天组件系列迭代（S1–S10）。凡改动命中 `applies-to` 或新增 Agent 组件/流式纯函数，写代码前与提交前都要按本文件核对。

## 写代码前必读

- 根目录 `README.md`：「消费方两处必配」（`README.md:27`）的源码直出与 Tailwind `@source` 模型、「组件清单」（`README.md:276`）与 `cn` 规则（`README.md:313`）、「LLM 友好索引」（`README.md:392`）。
- `.nonllis/spec/component-docs.md:27`「新增组件页」：示例文件、slug 登记、`pnpm -C docs build` 与浏览器验收方式。
- `src/test/llms.test.ts:48-64`：`llms.txt` 相对链接死链检查、`src/index.ts` re-export 源文件反向收录检查（匹配 `(<路径>)`）、锚点文件（`src/tokens.css`、`README.md`、`CHANGELOG.md`）检查。
- `src/components/ui/Disclosure.tsx`（`summary` / `actions` / `variant`）、`src/components/ui/JsonView.tsx`（`value` / `label` / `tag`）、`src/components/ui/Badge.tsx`、`src/icons.tsx` 的既有 API，复用前先读源码，不凭印象传参。

## 兼容与版本策略

- **`zhiyu`、`nontica` 已归档不再维护**：组件与状态机设计不为它们保留向后兼容垫片、双轨实现或旧 DOM/类串契约。
- 本包处于 `0.x` pre-1.0：破坏性改进走 minor（`0.x.0`），并在 `CHANGELOG.md` 对应版本段单独写明变更点与升级说明；纯 bugfix 走 patch（`0.x.y`）。版本分发走 git tag（`vX.Y.Z`），不发 npm registry。
- 包内所有引用点（实现、测试、`src/index.ts`、`docs/`、`template/`）在同一任务内同步迁移干净；不保留 `@deprecated` 重导出、旧 API shim 或两套并存的 reducer。
- 每个迭代 Step 以 `pnpm typecheck`、全量 `pnpm test`（含 `src/test/llms.test.ts`）与 `pnpm -C docs build` 全部以退出码 0 通过为完成前提。

## 样式、组件与依赖不变量

- **颜色只用语义 token**（`bg-surface`、`bg-surface-hover`、`bg-accent-soft`、`text-fg`、`text-fg-muted`、`text-fg-subtle`、`text-accent`、`border-border`、`text-success`/`text-warning`/`text-danger` 等，见 `src/tokens.css`）；禁止 `bg-blue-100`、`text-gray-500` 一类颜色字面量，禁止 `dark:` 分支，明暗差异由 token 承担。
- **Tailwind 类名必须是完整字面量**（Tailwind v4 通过 `@source` 扫源码，禁 `` `w-${n}` `` 这类拼接）；动态宽度/内边距等提供有限档位时用 `Record<...>` 查表，档位之外的值走内联 `style`（参考 `ChatComposer` 的 `accessoryWidth` 规则）。不使用 `tailwind-merge`，`className` 只用于调用方追加布局类。
- **受控优先**：受控值用 `value`/`open` 配 `onValueChange`/`onOpenChange`，非受控初始值用 `defaultValue`/`defaultOpen`；本地以 `prop !== undefined` 判断受控（照 `Disclosure.tsx` 写法），不引入 `@radix-ui/react-use-controllable-state`。状态优先级、自动行为与受控回写的取舍必须写进 JSDoc 和单测。
- **文案可覆盖**：默认简体中文集中 `DEFAULT_LABELS`，组件接 `labels?: Partial<XLabels>`；嵌套字典（如 `statusLabels`）写成 `Partial<Record<Key, string>>` 并在组件内 `{ ...DEFAULT_X, ...labels?.statusLabels }` 逐键合并，避免调用方只传一个 key 丢掉其余默认文案。
- **图标与按钮**：纯图标按钮用 `IconButton` 且 `aria-label` 必填；装饰性图标和 `Badge` 的 `dot` 圆点标 `aria-hidden`，语义由文字承载，状态不只靠颜色区分。图标优先取 `src/icons.tsx` 已有导出，确无对应语义再新增并走完整导出流程。
- **优先复用**：折叠用 `Disclosure`（`variant="plain" | "card"`），状态徽标用 `Badge`，JSON 展示用 `JsonView`（参数是 `value`，不是 `data`；对原始字符串会再走一次 `JSON.stringify`，流式未拼完的原始片段应直接用 `<pre>` 渲染），按钮用 `Button`/`IconButton`，正文用 `Markdown`，行内命令/路径用 `InlineCode`，输入区用 `ChatComposer`（含 `busy`、`onStop`、`attachments`、`accessory`、`accessoryWidth` 插槽/props），跟随滚动用 `useStickToBottom`。
- **零重运行时依赖**：不为 Agent 组件引入 `ai`、`zod`、`zustand`、`rxjs`、`@assistant-ui/*`、`@assistant-ui/react`、`antd`、`@tanstack/ai*`、`streamdown` 等新运行时依赖，也不引 `lucide-react`。参考外部开源设计时抄接口契约与纯逻辑，不搬样式体系和外部运行时类型。

## 目录、命名与导出契约

- UI 组件放 `src/components/ui/<Name>.tsx`，同目录共置 `<Name>.test.tsx`；纯状态机与纯分组函数放 `src/chat/*.ts`（零 React import）；纯工具函数放 `src/utils/*.ts` 并共置测试。测试里禁止新增 `node:fs` / `node` 类型依赖（包源码直出，消费方 `tsc` 会把 `src/` 纳入检查）。
- **纯状态机/分组函数是纯函数**：不读 `Date.now()` / `performance.now()` / `crypto.randomUUID()` / `Math.random()`，不访问 `window`、`localStorage`、网络或定时器。part ID 用 state 内单调递增 `seq` 等确定性计数器生成；50ms flush 定时器调度、SSE/WebSocket 传输与消息历史持久化都由消费方持有。UI 组件内部的计时（如思考耗时秒数）不受此限，但必须在 effect 里做并在卸载/状态变化时清理定时器。
- 统一从 `@non/ui` 根入口 `src/index.ts` 导出值（`export { ... }`）和类型（`export type { ... }`）；不新增 `package.json` 的 `exports` 子路径（已有 `markdown.css` 等专用 CSS 例外除外）。

## 无障碍与流式交互约定

- 消息列表滚动容器壳用 `role="log"`（或语义列表加可读标签），流式追加文本**不要**额外挂 `aria-live="assertive"`，避免读屏器每 50ms 重复打断播报。空列表/空态通过可组合插槽（如 `empty`）交给调用方或现有 `EmptyState`。
- **折叠行上的操作按钮**：优先放进 `Disclosure` 的 `actions` 槽（组件已提供不冒泡折叠的容器，`src/components/ui/Disclosure.tsx`）；不要直接塞进 `<summary>` 的可点击文本区域里。含交互按钮的折叠组件必须在**真实浏览器**中验证鼠标点击和键盘 Enter/Space 激活都**不会**误触发折叠（jsdom 测不准原生 `<details>`/`<summary>` 默认激活行为）。
- `Reasoning` 自动展开/延迟收起只作用于本次由组件自动展开的块，**不得覆盖用户手动展开或收起的选择**；自动收起延迟定时器在用户再次操作或 `isStreaming` 重新变为 true 时必须清理。
- `ApprovalCard` 审批后切到回执态（按钮移除换成回执文案）时：仅当状态变化由用户点击卡片内按钮触发时，才把焦点移到回执容器（`tabIndex={-1}`）；若状态变化来自外部流式推送，**不得抢**用户当前输入框的焦点。

## 流式数据契约锚点

### S2 之前：当前代码现状（修改本节下方 S2 段前以这里为准）

- `src/chat/streamReducer.ts:1` `ToolInvocation<TInput, TOutput>` 的 `status` 为 `'running' | 'done' | 'error'`，字段为 `toolCallId` / `toolName` / `input?` / `status` / `output?` / `errorText?`；tool 事件 `phase` 为 `'start' | 'end' | 'error'`。
- `src/chat/streamReducer.ts:48` `ChatStreamState` 是平行字段结构：`assistantMessageId?`、`content: string`、`reasoning: string`、`tools: ToolInvocation[]`、`pending: { kind: 'text' | 'reasoning'; delta: string }[]`；`src/chat/streamReducer.ts:147` `createChatStreamReducer()` 返回 `{ reduce(map, event), flushDue(map, ids), finalize(state, event) }`。
- 现行合并与终态行为：`delta` 只进 `pending`；`reduce` 遇到 `tool` 事件时**不先 flush pending**（直接 `mergeInvocation` 到 `tools` 数组），只有 `flushDue` 或 `finalize` 才把 `pending` 追加到 `content`/`reasoning` 末尾；`done` 事件 `content: string` 为**必填**且无条件覆盖 `content`（`reasoning` 传入时覆盖），`error` 带 `error: string`。`done`/`error` 在 `reduce` 内调 `finalize` 后把该 `conversationId` 桶从活跃 map 删除；消费方若在删桶前自行取终态需先调 `finalize`。
- `src/index.ts:100-114` 当前导出 `createChatStreamReducer` 及相关类型、`Markdown`、`ChatComposer`、`useStickToBottom`/`isNearBottom`；`useStickToBottom` 现行默认贴底动效为 `smooth`，`isStuck()` 读 ref 不触发重渲染。S2 之前改动这些签名或默认行为按破坏性改动处理。

### S2 目标契约（S2 任务内原地切换，并在同一任务把本节更新为现行契约）

- **原地替换不双轨**：保留文件 `src/chat/streamReducer.ts` 与工厂名 `createChatStreamReducer<TInput = unknown, TOutput = unknown>()` 和 `{ reduce, flushDue, finalize }` 形状；删除 `content`/`reasoning`/`tools` 三桶平行结构与旧 `ToolInvocation` 三态，原地重写 `src/chat/streamReducer.test.ts`（不写旧测试保留 shim）。
- **统一工具状态类型**：在 `src/chat/streamReducer.ts` 定义并导出 `ToolCallStatus`：
  `'input-streaming' | 'running' | 'approval-requested' | 'denied' | 'done' | 'error'`。
  tool part 的 `status` 与 `ToolCall` 组件的 `status` 共用这一个联合类型；`ToolCall.tsx` 只 `import type` 引用，不定义第二套工具状态枚举，也不写转换适配函数。
- **状态与 part 结构**：`ChatStreamState` 含 `parts`（有序数组，元素 `ChatPart` 判别联合：`text` / `reasoning` / `tool`，各带确定性 `id`；`tool` 含 `toolCallId`、`toolName`、`status: ToolCallStatus`、`inputText: string`（累积原始参数片段，不与 `input` 混用）及可选 `input` / `output` / `errorText`）、`pending`、`seq`（供生成确定性 part id）、运行状态与可选 `messageId`。
- **事件与合并规则**：
  - `delta`（`kind: 'text' | 'reasoning'`）进 `pending`；`flushDue` 把 pending 按到达顺序合并进**末尾同类型 part**，末尾类型不同则新开 part（text 与 reasoning 交错不得串桶）。
  - tool 事件按 `phase` 判别联合：`'input-start' | 'input-delta' | 'input-end' | 'output' | 'error' | 'approval'`。
    - `input-start` 建 `input-streaming` part（同 `toolCallId` 已存在则幂等）；`input-delta` 只往 `inputText` 追加字符串（**不在半截 JSON 上做 `JSON.parse`**）；`input-end` 置 `running` 并落定 `input`（未传时对 `inputText` 做 `try/catch` 解析）。
    - `output` → `done` 写 `output`；`error` → `error` 写 `errorText`；`approval` 按 `approved` 为 `undefined` / `true` / `false` 分别映射 `approval-requested` / `running` / `denied`。
  - **`flush-before-structural-event` 不变量**：任何 tool 事件、运行 `done`、`error` 事件到达时，**必须先把 `pending` 冲刷进 `parts` 再做结构变更**，防止尚未 flush 的文本在之后追加到工具 part 后面导致顺序颠倒。
  - `done` 事件**不再携带全量 `content` 覆盖字段**（多段交错 parts 无法由单个字符串无损回填）；终态生命周期与现行一致（`done`/`error` 在 `reduce` 内 finalize 后从活跃 map 删桶；`finalize` 返回含终态 `parts` 的快照，并把仍处于非终态（`input-streaming` / `running` / `approval-requested`）的工具统一标为 `error` 且写 `errorText: '已中断'`，与现行 `finalizeRunningTools` 的中断标记一致）。
- **不可变性**：无变化的 `reduce` / `flushDue` 返回原 map 引用；只改动的桶/part 建新引用，未改动 part 保持原对象引用不变。
- **纯分组函数 `groupChatParts`**（与状态机同任务交付，`src/chat/` 下纯 `.ts` 或同文件导出）：
  把 `readonly ChatPart[]` 按**相邻连续**同类分组成 `part`（text 单条）、`group-reasoning`（连续 reasoning 数组）、`group-tool`（连续 tool 数组，附 `active`（组内有任一 `input-streaming`/`running`/`approval-requested` 即为 true）与 `hasError`（组内有 `error`）汇总）。被 text 或其他 part 隔开的同类项不得合并。连续 `group-reasoning` 在 UI 上渲染成单个 `Reasoning` 时，`isStreaming` 的判定口径在组件示例/契约里写清楚。

## 五件套同步与验收清单

每次新增导出或改变公开 API 时，同任务一次改齐：

1. **`src/index.ts`**：导出组件/函数值与对应 `export type`。
2. **`llms.txt`**：在合适分组加「（`[<源码路径>](src/...)`）+ 一句话 API 摘要」，格式与现有条目一致；相对路径链接必须指向真实文件，且每个 `src/index.ts` re-export 源文件在 `llms.txt` 中至少出现一次 `(src/...)` 形式链接（`src/test/llms.test.ts` 锁定）。纯类型-only 导出若与组件同文件不会单独触发源文件检查，但仍应在对应条目说明中提及导出的类型名。
3. **`README.md`**：「组件清单」（`README.md:276`）表格加行或更新说明；若消费方需额外 CSS 或 Vite `optimizeDeps` 配置，同步改「消费方两处必配」与快速开始说明（尽量不加新 CSS 文件）。
4. **`CHANGELOG.md`**：写入 `## Unreleased`（后续若已收口版本段则放新版本 `Unreleased`）；破坏性改动单列「破坏性变更 / 升级说明」条目。
5. **文档站**：新建 `docs/src/examples/<Name>Example.tsx`（默认导出预览组件、自包含所需 Provider、Markdown 示例引入 `@non/ui/markdown.css` 和 highlight.js 主题），并在 `docs/src/components.ts` 登记 slug、标题、说明。
6. **本规范 frontmatter**：新增 Agent 组件或新增 `src/chat/`、`src/utils/` 模块时，把对应路径模式补进本文件顶部 `applies-to`（不写 `'src/index.ts'` 这类过宽 glob，避免普通导出改动误命中）。

收尾前依次执行并核对退出码为 0：

```bash
pnpm typecheck
pnpm exec vitest run <本Step相关测试文件> src/test/llms.test.ts   # 开发过程窄跑定位
pnpm test                                                        # 提交前全量
pnpm -C docs build                                               # 含 tsc --noEmit + vite build
```

浏览器验收（按 `.nonllis/spec/component-docs.md`）：起预览/开发服务打开 `#/components/<slug>`，核对直达加载、交互流转（含模拟流式与审批点击）、复制源码内容可运行、320px 视口无横向溢出（长工具名/长 URL/长参数 `min-w-0` + `truncate` 或换行策略）、浅色与深色主题下文字/边框/徽标可读、`<summary>`/折叠区按钮点击与键盘操作不误折叠。

## 基线与已知仓库状态（截至 2026-12-28 S0）

- S0 修改前实测 `pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 均以退出码 0 通过。
- 当时主检出工作区已有与本系列无关的未提交修改 `src/components/ui/ToastProvider.tsx`、`docs/src/examples/ToastProviderExample.tsx` 以及未跟踪路径（`.nonllis/.gitignore`、`.openidea/`、`AGENTS.md`）。后续任务不得覆盖、顺手修改或混入提交；提交只用 selective commit 精确指定本任务文件。这些既有改动若已被主人在后续提交或清理，以届时 `git status` 实况为准。
- `nonllis_task status` 曾显示其他 worktree 的历史任务 `12-25-file-upload` 处于 `in_progress without any pointer`（对应代码已合入 master）。与本系列无关，不要顺手改动其他 worktree 的任务状态。
- **S8 发版核对项**：`v0.10.0` 之后已有 `FileUpload`、DataTable P0–P2 系列增强、Toast 六种位置/滑动关闭/异步堆叠增强合入 `master`，但截至 S0 未写入 `CHANGELOG.md` 的 `## Unreleased`。S8 收口 `0.11.0` 前必须对照 `git log v0.10.0..HEAD` 逐项复核补登，不得只凭 `Unreleased` 现有文本发版。
