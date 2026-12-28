# Step 0 基线核查记录（2026-12-28）

> 一次性基线快照，供 S1–S8 对照；不作为长期测试计数断言写进 `.nonllis/spec/agent-ui.md`。

## 1. 环境与本分支状态

- 代码根：`/home/non/Projects/non-ui-kit/non-ui-kit-react`（主检出 `main`，分支 `master`）。
- 当前 HEAD：`c3f23e2 chore(task): 12-25-file-upload 归档与 journal`。
- `package.json` version：`0.10.0`；最新 tag：`v0.10.0`（另有 `v0.8.0` 等历史 tag）。
- `nonllis_task status` 既有状态：本任务创建前 `Status: no_task`；存在其他 worktree 任务遗留异常 `12-25-file-upload  in_progress  tracked  master`（`../non-ui-kit-react-file-upload`），`anomalies: in_progress without any pointer: 12-25-file-upload`。本任务不处理该异常。

## 2. 既有未提交工作区改动（非本任务产生，不动不提交）

修改前 `git status --short` 输出：

```text
 M docs/src/examples/ToastProviderExample.tsx
 M src/components/ui/ToastProvider.tsx
?? .nonllis/.gitignore
?? .openidea/
?? AGENTS.md
```

- 已跟踪改动统计：`ToastProvider.tsx` 与 `ToastProviderExample.tsx` 合计 `75 insertions(+), 40 deletions(-)`，无 staged 改动（`git diff --cached --stat` 为空）。
- 上述文件属于用户或其他工作的未提交改动，本任务不读取改动意图、不修改、不暂存、不提交。

## 3. 修改前基线验证命令与结果（2026-12-28 实测）

在保留上述既有工作区改动的状态下执行，三条命令全部通过：

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `pnpm typecheck` | 0 | `tsc --noEmit` 通过 |
| `pnpm test` | 0 | Vitest `4.1.11`，Test Files `54 passed (54)`，Tests `638 passed (638)`，Duration `5.25s` |
| `pnpm -C docs build` | 0 | `tsc --noEmit && vite build` 通过（vite `8.4.5`，835 modules，built in `808ms`） |

验证后 `git status --short` 与验证前完全一致（`docs/dist/` 已被 `.gitignore` 的 `dist/` 规则忽略），说明基线验证未引入额外工作区改动。

## 4. `v0.10.0..HEAD` 已提交内容与 CHANGELOG `Unreleased` 差异

`git log --oneline v0.10.0..HEAD` 显示，`v0.10.0` 之后已合入的 feature 包括：

- `SegmentedControl` 打样（`96dee1d`）
- 主题配色换肤（`b6a1cec`）与自定义配色（`8d104c7`）
- Toast 展开堆叠/操作/异步反馈（`2201ea3`）与六种位置/滑动关闭（`c123398`）
- DatePicker 键盘/ARIA 与 range/multiple（`24ec6c9`）
- DataTable 接入 TanStack Table v9 及 P0–P2 多阶段增强（`f701292`、`08f77cd`、`81f84e7`、`7f03f5a`、`5cc1c11`、`5ab3f5e`、`239cd96`、`9c2f7b4` 等）
- `FileUpload` 组件（`1a0b603`）

但当前 `CHANGELOG.md` 的 `## Unreleased` 只写了 DatePicker、自定义配色、主题配色与 SegmentedControl；**Toast 增强、DataTable P0–P2 增强与 FileUpload 未出现在 `Unreleased` 中**（`docs` 的组件清单已包含 FileUpload 等，README 组件清单亦含 `FileUpload`）。

处理决策：本 Step 属规范基线任务，不修改 `CHANGELOG.md`；S8 收口 `0.11.0` 前必须对照 `git log v0.10.0..HEAD` 复核补登上述条目，不得只凭现有 `Unreleased` 文本发版。

## 5. 本 Step 相关代码锚点（S2 前现状）

- `src/index.ts:100-114`：聊天流式状态机、`Markdown`、`ChatComposer`、`useStickToBottom` 导出。
- `src/chat/streamReducer.ts:1`：`ToolInvocation.status` 为 `'running' | 'done' | 'error'`。
- `src/chat/streamReducer.ts:48`：`ChatStreamState` 含 `assistantMessageId?`、`content`、`reasoning`、`tools`、`pending`。
- `src/chat/streamReducer.ts:147`：`createChatStreamReducer` 返回 `{ reduce, flushDue, finalize }`。
- `docs/src`、`template/src` 中无 `createChatStreamReducer`、`ChatStreamState`、`ToolInvocation`、`useStickToBottom` 调用（grep 无匹配）。
- `src/test/llms.test.ts:48-64`：三条测试锁定 `llms.txt` 相对链接存在性、`src/index.ts` re-export 源文件反向收录（匹配 `(<路径>)`）、锚点文件（`src/tokens.css`、`README.md`、`CHANGELOG.md`）在索引内。

## 6. S0 文件定稿后的实施后验证（2026-12-28）

本节记录于所有规范文件定稿之后执行的三条命令实测输出，写入后不再改动被评审文件：

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `pnpm typecheck` | 0 | `tsc --noEmit` 通过 |
| `pnpm test` | 0 | Vitest 全量通过（Test Files 54 passed (54);Tests 638 passed (638)） |
| `pnpm -C docs build` | 0 | `tsc --noEmit && vite build` 通过（835 modules transformed.;built in 300ms） |
