# AI Agent 组件迭代 Step 0：规范基线

## Goal
建立 AI Agent / 聊天组件迭代的项目级规范 `.nonllis/spec/agent-ui.md` 并登记进 `.nonllis/spec/index.md`，固化兼容策略、工程不变量、数据契约演进锚点与验收清单，为后续 S1–S8 提供统一约束；本 Step 不修改任何产品代码。

## Requirements
- **新建 `.nonllis/spec/agent-ui.md`**：沿用仓库现有规范格式（YAML frontmatter `applies-to` + 正文标题与条款，参考 `.nonllis/spec/file-upload.md`）。`applies-to` 只放当前真实存在的相关路径（`src/components/ui/Markdown*`、`src/components/ui/ChatComposer*`、`src/chat/**`、`src/hooks/useStickToBottom*`），并约定后续新增 Agent 组件时在对应 Step 把文件路径补进该 `applies-to`；不写 `'src/index.ts'` 这类过宽 glob，避免普通导出改动误命中。正文包含：
  1. **适用范围与写代码前必读**：根目录 `README.md` 语义令牌与源码直出约束、`src/test/llms.test.ts:48-64` 索引双向锁、`.nonllis/spec/component-docs.md:27` 新增组件页流程。
  2. **兼容与版本策略**（用户已拍板决策）：
     - `zhiyu`、`nontica` 已归档不再维护，组件与状态机设计不为它们保留向后兼容垫片、双轨实现或旧 DOM/类串契约；
     - 本包处于 `0.x` pre-1.0：破坏性改进走 minor（`0.x.0`）并在 `CHANGELOG.md` 单独写明变更点与升级说明，纯 bugfix 走 patch；
     - 包内所有引用点（实现、测试、导出、`docs/`、`template/`）在同一任务内同步迁移干净，不留 deprecated 重导出或旧 API shim；
     - 每个迭代 Step 以 `pnpm typecheck`、全量 `pnpm test`（含 `llms.test.ts`）与 `pnpm -C docs build` 全绿为完成前提。
  3. **样式、组件与依赖不变量**：
     - 颜色只用语义 token，禁颜色字面量与 `dark:` 分支；Tailwind 类名必须是字面量（尺寸/行数等动态值走档位查表，越界走内联 `style`），不使用 `tailwind-merge`，`className` 只追加布局类；
     - 受控优先（`value`/`open` + `onValueChange`/`onOpenChange`，非受控给 `default*`），本地以 `prop !== undefined` 判断受控，不引 `@radix-ui/react-use-controllable-state`；
     - 默认文案简体中文集中 `DEFAULT_LABELS` + `labels?: Partial<XLabels>`；嵌套字典如 `statusLabels` 用 `Partial<Record<...>>` 并逐键合并默认值；
     - icon-only 按钮用 `IconButton` 且 `aria-label` 必填，装饰图标 `aria-hidden`，状态不只靠颜色表达；
     - 优先复用 `Disclosure`、`Badge`、`JsonView`（入参为 `value`/`label`/`tag`）、`Button`/`IconButton`、`Markdown`、`InlineCode`、`ChatComposer`、`useStickToBottom` 与 `src/icons.tsx` 既有图标；
     - 零重运行时依赖：不引入 `ai`、`zod`、`zustand`、`rxjs`、`@assistant-ui/*`、`antd`、`@tanstack/ai*`。
  4. **目录、命名与导出契约**：组件在 `src/components/ui/<Name>.tsx` + 同目录 `<Name>.test.tsx`；纯状态机与纯分组函数在 `src/chat/*.ts`（零 React import、纯函数内部禁 `Date.now()` / `crypto.randomUUID()`，part ID 用 state 内计数器生成，定时器调度与网络传输外置）；纯工具函数在 `src/utils/*.ts`；统一从 `@non/ui` 根入口 `src/index.ts` 导出值与 `export type`，不新增 `package.json` 子路径 `exports`。
  5. **无障碍与流式交互约定**：消息列表壳带 `role="log"`，流式文本不额外挂 `aria-live="assertive"`；放在 `<summary>` 内的按钮不得误触发折叠（必须真实浏览器验证点击与键盘激活，必要时 `preventDefault()`）；`Reasoning` 自动展开/延迟收起不得覆盖用户手动选择；`ApprovalCard` 回执态只在用户点击按钮触发状态流转时恢复焦点，外部状态变化不抢输入焦点。
  6. **流式数据契约锚点（严格区分「当前代码现状」与「S2 切换目标」）**：
     - 写明 **S2 之前当前代码现状**：`src/chat/streamReducer.ts:1` `ToolInvocation.status` 为 `'running' | 'done' | 'error'`，`src/chat/streamReducer.ts:48` `ChatStreamState` 为 `content` / `reasoning` / `tools` / `pending`（`src/chat/streamReducer.ts:147` 工厂名 `createChatStreamReducer`），`src/index.ts:100-114` 导出与 `useStickToBottom` 现行签名保持不变；
     - 写明 **S2 目标契约（S2 任务内原地切换并同步更新本节）**：保留 `src/chat/streamReducer.ts` 路径与 `createChatStreamReducer` 工厂名，状态改为有序 `parts`（`text` / `reasoning` / `tool`）+ `pending` + `seq`；导出共享 `ToolCallStatus` 6 态（`'input-streaming' | 'running' | 'approval-requested' | 'denied' | 'done' | 'error'`），tool part 与 `ToolCall` 直接共用；tool `phase` 为 `'input-start' | 'input-delta' | 'input-end' | 'output' | 'error' | 'approval'`；`flush-before-structural-event`（任何 tool / done / error 事件先冲刷 pending 再改结构）；`done` 不再用全量 `content` 覆盖 parts；终态生命周期与旧版一致（`done`/`error` 从活跃 map 删桶，`finalize` 先取终态）；同任务落地纯函数 `groupChatParts`（相邻同类分组合并与 `active`/`hasError` 汇总），删除旧三桶逻辑并原地重写 `src/chat/streamReducer.test.ts`。
  7. **五件套同步与验证清单**（每次新增或修改导出必查）：
     - `src/index.ts`（值 + `export type`）→ `llms.txt`（含 `(<相对路径>)` 链接与有效源文件）→ `README.md` 组件清单 → `CHANGELOG.md` `## Unreleased` → `docs/src/examples/<Name>Example.tsx`（默认导出、自包含）+ `docs/src/components.ts` 登记；
     - 新增组件时同步把路径补进 `agent-ui.md` 的 `applies-to`；
     - 验证命令：`pnpm typecheck`、窄跑相关测试 + `src/test/llms.test.ts`、收尾全量 `pnpm test`、`pnpm -C docs build`；浏览器核验 `#/components/<slug>` 直达、交互、复制源码、320px 窄屏不横向溢出、浅色/深色两套主题及真实 `<summary>` 交互。

- **更新 `.nonllis/spec/index.md`**：在 `## Pre-Development Checklist`（`.nonllis/spec/index.md:8`）按现有格式加一行指向 `[AI Agent 与聊天组件契约](agent-ui.md)`；在 `## Quality Check`（`.nonllis/spec/index.md:20`）加一条指向该文件验收清单的检查项。
- **记录可复现基线**：
  - 基线命令输出与仓库状态核查保存在任务目录 `research/baseline.md`（一次性数据，如 638 个测试通过数，**不硬编码进长期规范**以免误导后续测试计数）；
  - 在 `agent-ui.md` 写一段不含具体测试总数的基线摘要（2026-12-28 基线全绿、当前工作区既有 `ToastProvider` 两处未提交修改不属于本系列任务、S8 发版前需对照 `git log v0.10.0..HEAD` 核对 `CHANGELOG.md` `Unreleased` 完整性——目前 `FileUpload`、DataTable 多阶段增强与 Toast 位置/滑动增强已合入 `master` 但未出现在 `Unreleased` 中）。
- **排除项（Non-goals）**：
  - 不改 `src/**`、`docs/**`、`template/**`、`package.json`、`llms.txt`、`README.md`、`CHANGELOG.md` 及其他既有 spec 正文（除 `.nonllis/spec/index.md` 新增登记行）；
  - 不触碰、不修复、不提交用户既有工作区改动（`src/components/ui/ToastProvider.tsx`、`docs/src/examples/ToastProviderExample.tsx`）及未跟踪文件（`.nonllis/.gitignore`、`.openidea/`、`AGENTS.md`）；
  - 不处理其他 worktree 遗留的非本任务状态异常（`nonllis_task status` 显示的 `12-25-file-upload` `in_progress without any pointer`），不在本任务顺手补登历史 CHANGELOG 遗漏（记入 S8 核对项）；
  - 不做 `git push`、不打 tag。

## Acceptance Criteria
- [ ] `.nonllis/spec/agent-ui.md` 存在且含 `applies-to` frontmatter，完整覆盖上述 7 组条款；条款中的「当前代码现状」与 S0 完成后的真实代码一致，「S2 目标契约」有明确标签区分，不与现行测试矛盾。
- [ ] `.nonllis/spec/index.md` 的 `Pre-Development Checklist` 与 `Quality Check` 均包含指向 `agent-ui.md` 的相对链接条目，链接目标真实存在。
- [ ] 产品代码、样式、测试与构建配置零改动：`git status --short` 对比基线仅多出 `.nonllis/spec/agent-ui.md`（新增）、`.nonllis/spec/index.md`（修改）及本任务目录文件；既有 `ToastProvider*` 修改与 untracked 文件内容与状态原样保留、未被暂存或提交。
- [ ] 以下验证命令在最后一次文件修改后全部以退出码 0 通过，且结果写入任务记录：`pnpm typecheck`、`pnpm test`（含 `src/test/llms.test.ts`）、`pnpm -C docs build`。
- [ ] 按当前 `Delegation: review` 与 `/nonllis-finish` 规则完成要求的评审（若触发独立只读评审则评审通过且无阻断问题），再经 selective commit 仅提交本任务范围内文件（获批即覆盖范围内必要的本地提交；不 push、不打 tag）。

## Decisions
- 兼容与版本策略采用用户已确认的决策：`zhiyu`、`nontica` 归档不考虑其兼容；pre-1.0 破坏性改进走 `0.x.0` minor 并写明升级说明；仓内调用点同一任务内迁移干净，不留旧 API shim。
- 长期规范只沉淀稳定规则与契约，一次性基线数字（测试个数、耗时、commit 清单）放任务目录 `research/baseline.md`。
- `ToolCallStatus` 与 tool part `status` 在 S2 共用同一 6 态联合，放在 `src/chat/streamReducer.ts` 定义并由 `src/index.ts` 导出，`ToolCall.tsx` 引用类型，避免循环运行时依赖与重复适配函数。
