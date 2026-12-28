# AI Agent 组件迭代 Step 8：全链路示例、v0.11.0 发版与 Releases 补充

## Goal
完成全链路 parts 聊天示例页与 README 组合说明；对照 `git log v0.10.0..HEAD` 补全 `CHANGELOG.md` `Unreleased` 的历史遗漏，收口为 `## 0.11.0（2026-12-28）` 并 bump `package.json` 到 `0.11.0`、打本地 tag `v0.11.0`；按用户授权创建 GitHub Releases（v0.11.0 + 补齐历史缺失的 Releases）。

## Requirements
- **全链路示例 `docs/src/examples/AgentChatExample.tsx` + `docs/src/components.ts` 登记 `page('agent-chat', 'AgentChat', ...)`**：
  - 默认导出、自包含、用 React state 模拟事件流驱动**新的 `createChatStreamReducer` + `groupChatParts`**（不再写旧 `content/reasoning/tools` 三桶示例，不写旧→新迁移指南）。
  - 串起链路：`MessageList` + `Message`（user/assistant/system）；assistant 消息内按 `groupChatParts` 渲染 `group-reasoning` → `Reasoning`（`isStreaming` 口径按组内最后一段状态）、`group-tool` → 连续 `ToolCall`（含 `input-streaming` → `running` → `done`/`error`，以及一个 `approval-requested` 内嵌或下挂 `ApprovalCard`）、`part(text)` → `Markdown`（`streaming` 光标）；尾部 `Sources`；侧栏或消息内 `AgentSteps` 模拟计划推进；底部 `ChatComposer`（`busy` / `onStop` / `accessory`）。
  - 点击「允许/拒绝」真实推进 `ApprovalCard` 状态并继续事件流；提供「重放」按钮便于复现。所有 URL 经 `Sources` 的 `safeHref` 保护，示例内不引入新依赖。
- **README.md**：补一小节「Agent 聊天组合示例」，说明哪些件负责 UI、哪些状态归消费方（reducer/pending flush/定时器/持久化）。
- **CHANGELOG.md**：
  - 先对照 `git log v0.10.0..HEAD` 补登 `Unreleased` 遗漏条目：`FileUpload`（`1a0b603`）、Toast 六种位置/滑动关闭/异步堆叠（`2201ea3`、`c123398`）、DataTable 接入 TanStack Table v9 及 P0–P2 多阶段增强（`f701292` 等）、主题配色换肤与自定义配色已在 `Unreleased` 则核对措辞；
  - 再把全部 `Unreleased` 收口为 `## 0.11.0（2026-12-28）`，其中本次 Agent 系列 S1–S7 的破坏性变更（`ChatStreamState` 有序 `parts`、`ToolCallStatus` 6 态、`done` 无全量 `content`、`useStickToBottom` 默认 `'auto'`、`stick(behavior?)`）集中列入「破坏性变更 / 升级说明」，写清升级要点；保留 `## Unreleased` 空段供后续使用。
- **`package.json` version**：`0.10.0` → `0.11.0`；本地打 tag `v0.11.0`（不 push 代码与 tag，除非用户单独要求；GitHub Release 由 `gh` API 创建）。
- **GitHub Releases 补充**（用户已明确授权「同意发版，并且希望能够补充 Releases」）：
  - 核查 `gh release list --repo Nondirectional/non-ui-kit-react` 现状：目前仅 `v0.1.0`–`v0.2.3` 有 Release，其余 tag 无 Release。
  - 为**已有 tag 且 CHANGELOG 有对应版本段**的 13 个版本补建 Release：`v0.2.4`、`v0.2.5`、`v0.2.6`、`v0.2.7`、`v0.2.8`、`v0.3.0`、`v0.4.0`、`v0.5.0`、`v0.6.0`、`v0.7.0`、`v0.7.1`、`v0.8.0`、`v0.10.0`；每个 Release 标题 `@non/ui vX.Y.Z`，正文直接取 CHANGELOG 对应版本段（去掉 Markdown 一级标题与日期行后保留原文），不臆造内容。
  - 创建 `@non/ui v0.11.0` Release（tag `v0.11.0`，正文取 `## 0.11.0` 段），设为 latest；若 `gh` 创建 tag 需要目标提交，使用当前 HEAD（含 0.11.0 发版提交）。
  - `CHANGELOG` 有 `0.9.0` 段但仓库无 `v0.9.0` tag：默认不补建历史 tag，收尾时报告该缺口由用户决定。
- **验证**：`pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全绿；浏览器核验 `#/components/agent-chat` 直达、完整交互、复制源码、320px 窄屏无横向溢出、浅色/深色可读；独立只读评审通过后 selective commit（仅本任务文件，排除 `ToastProvider*` 与 untracked 文件）。

## Acceptance Criteria
- [ ] `AgentChatExample` 串联全部 Agent 组件并跑通真实 reducer + `groupChatParts` 事件流；README 组合说明到位。
- [ ] `CHANGELOG.md` 已补登 `v0.10.0..HEAD` 遗漏条目并收口为 `0.11.0（2026-12-28）`，破坏性变更与升级说明完整；`package.json` version=0.11.0；本地 tag `v0.11.0` 存在。
- [ ] GitHub Releases 已补齐 13 个历史 tag + 新建 `v0.11.0`（latest），正文与 CHANGELOG 对应段一致；`v0.9.0` 无 tag 的缺口已报告。
- [ ] 三项验证全绿、浏览器验收通过、独立只读评审通过；selective commit 仅含本任务文件，不 push 代码与 tag。

## Non-goals
- 不做实际消费方升级演练（`zhiyu`/`nontica` 已归档）；不补建 `v0.9.0` 历史 tag（除非用户后续要求）。
- 不改 `src/**` 组件实现；不引入新运行时依赖；不把 `ToastProvider*` 既有未提交改动混入提交。
