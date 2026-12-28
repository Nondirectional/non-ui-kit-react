# AI Agent 组件迭代 Step 3：ToolCall 工具调用卡

## Goal
新增 `ToolCall` 工具调用卡组件，直接复用 Step 2 的 `ToolCallStatus`（`import type`，无第二套枚举、无适配函数），覆盖 6 态徽标、原始参数片段、JSON 入参/出参、错误文案与自定义 body 插槽；完成五件套与文档示例。

## Requirements
- **新建 `src/components/ui/ToolCall.tsx` + `src/components/ui/ToolCall.test.tsx`**：
  - 从 `../chat/streamReducer` 以 `import type` 引用 `ToolCallStatus`，并在本文件 `export type { ToolCallStatus }`（或直接由根入口统一导出 Step 2 的类型，不定义第二套工具状态枚举、不写 `toToolCallStatus` 适配函数）。
  - 导出契约：
    ```ts
    export interface ToolCallLabels {
      parameters: string
      result: string
      statusLabels: Record<ToolCallStatus, string>
    }
    export interface ToolCallProps {
      toolName: string
      status: ToolCallStatus
      input?: unknown
      output?: unknown
      errorText?: string
      /** input-streaming 时的原始参数片段；未拼完的 JSON 字符串不二次 JSON.stringify */
      inputText?: string
      /** 折叠行上显示的摘要 chip（如搜索词、文件路径） */
      summary?: ReactNode
      open?: boolean
      defaultOpen?: boolean // 默认 false
      onOpenChange?: (open: boolean) => void
      /** 传入时替换默认 body（input/output 区），折叠行保持不变 */
      children?: ReactNode
      labels?: Partial<Omit<ToolCallLabels, 'statusLabels'>> & {
        statusLabels?: Partial<Record<ToolCallStatus, string>>
      }
      className?: string
    }
    ```
  - 默认文案（简体中文）：`parameters: '参数'`、`result: '结果'`、`statusLabels`：`input-streaming: '参数生成中'`、`running: '执行中'`、`approval-requested: '待确认'`、`denied: '已拒绝'`、`done: '已完成'`、`error: '失败'`。`statusLabels` 逐键浅合并 `{ ...DEFAULT_STATUS_LABELS, ...labels?.statusLabels }`，只覆盖一个 key 时其余仍是默认。
  - 外壳复用 `Disclosure variant="card"`；`open !== undefined` 判受控（由 `Disclosure` 承担），`defaultOpen=false`，`onOpenChange` 透传；`className` 只追加布局类。
  - 折叠行 `summary`：左侧 `IconSliders`（`aria-hidden`）+ `toolName`（`min-w-0 truncate`）+ `Badge`（`dot` + 状态文字，**状态不只靠颜色表达**；映射 `input-streaming`/`running` → `accent`、`approval-requested` → `warning`、`done` → `success`、`denied` → `neutral`、`error` → `danger`）；右侧放可选 `summary` chip（`min-w-0 truncate`）。
  - 默认 body：
    - `input-streaming`：`inputText` 非空时用 `<pre>` 等宽块渲染原始片段（**不传 `JsonView`，否则会对字符串再 `JSON.stringify` 一次带引号与转义符**）；`inputText` 为空时显示「参数生成中…」文案（纳入 `labels` 或固定文案，文档写明）。
    - `input !== undefined`：`<JsonView value={input} label={labels.parameters} tag={toolName} />`。
    - `status === 'done' && output !== undefined`：`<JsonView value={output} label={labels.result} />`。
    - `status === 'error' && errorText`：显示 `text-danger` 错误块（不塞进 `JsonView`）。
    - 传了 `children` 时替代以上默认 body。
  - 颜色只用语义 token（禁颜色字面量与 `dark:` 分支），Tailwind 类名完整字面量，不引 `tailwind-merge`，零新增运行时依赖。
  - 测试覆盖：6 态徽标映射与文字、`statusLabels` 单键覆盖、受控/非受控展开与 `onOpenChange`、`inputText` 原始片段（`pre` 不二次序列化）、`input`/`output` 走 `JsonView`、`errorText` 错误块、`children` 替换 body、循环引用对象不崩、长 `toolName` / 长摘要 chip 窄屏布局类存在、`className` 追加。
- **五件套同步**：
  1. `src/index.ts`：导出 `ToolCall` 与 `export type { ToolCallProps, ToolCallLabels }`（`ToolCallStatus` 已在 Step 2 从根入口导出，不重复导出）。
  2. `llms.txt`：在「聊天 UI」分组加 `[ToolCall](src/components/ui/ToolCall.tsx)` 条目，写明 `status` 直接共用 `ToolCallStatus`。
  3. `README.md`：组件清单加 `ToolCall` 行。
  4. `CHANGELOG.md`：`## Unreleased` 追加新增 `ToolCall` 条目（默认值、6 态映射、纯新增兼容承诺）。
  5. `docs/src/examples/ToolCallExample.tsx`（默认导出、自包含、展示 6 态与流式 `inputText` / 自定义 body / 受控展开）+ `docs/src/components.ts`「内容与聊天」分组登记 `page('tool-call', 'ToolCall', ...)`。
  6. `.nonllis/spec/agent-ui.md`：把 `src/components/ui/ToolCall*` 补进 `applies-to`。

## Acceptance Criteria
- [ ] `ToolCall` 复用 `ToolCallStatus` 无适配函数，6 态徽标/文案/入参出参/错误/自定义 body 全部通过测试。
- [ ] `pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全绿；五件套齐、`llms.test.ts` 反向锁通过。
- [ ] 浏览器核验 `#/components/tool-call`：直达、折叠交互、复制源码、320px 窄屏无横向溢出、浅色/深色可读。
- [ ] 独立只读评审通过并 selective commit 仅提交本任务文件，不 push、不打 tag。

## Non-goals
- 不做 Zod / JSON Schema 校验；不在组件里 import `ai` 包或任何流式协议类型。
- 不做复制按钮或其他 `actions` 槽交互（避免 `<summary>` 内按钮误折叠的额外风险）。
- 不新增图标；不改 Step 2 状态机或既有组件。
