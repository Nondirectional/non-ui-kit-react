# AI Agent 组件迭代 Step 6：ApprovalCard 审批回执组件

## Goal
新增 HITL 人工审批与回执卡 `ApprovalCard`，状态直接对齐 Step 2 的 `ToolCallStatus` 子集（无状态映射适配器），保证用户点击按钮后焦点不丢失、外部状态变化不抢输入框焦点；完成五件套与文档示例。

## Requirements
- **新建 `src/components/ui/ApprovalCard.tsx` + `src/components/ui/ApprovalCard.test.tsx`**：
  - 状态类型直接复用 Step 2 的工具状态子集，不造第二套命名：
    ```ts
    export type ApprovalStatus = 'approval-requested' | 'running' | 'done' | 'denied'
    ```
    与 `ToolCallStatus` 对应成员逐字一致，tool part 状态可直接传入（无 `toApprovalStatus` 映射函数）。
  - 导出契约：
    ```ts
    export interface ApprovalCardLabels {
      title: string          // 默认「执行确认」
      approve: string        // 默认「允许本次」
      alwaysApprove: string  // 默认「总是允许」
      deny: string           // 默认「拒绝」
      approvalRequestedReceipt: string // 默认「等待确认」
      runningReceipt: string // 默认「已允许，执行中」
      doneReceipt: string    // 默认「已完成」
      deniedReceipt: string  // 默认「已拒绝」
    }
    export interface ApprovalCardProps {
      status: ApprovalStatus
      title?: ReactNode               // 不传用 labels.title；可传具体操作名（如「删除文件」）
      description?: ReactNode
      command?: string                // 只读等宽展示命令/路径/关键参数摘要
      details?: ReactNode             // 自定义详情（如 DiffView / JsonView / 参数表）
      onApprove?: () => void
      onAlwaysApprove?: () => void    // 不传则不渲染「总是允许」按钮
      onDeny?: () => void
      labels?: Partial<ApprovalCardLabels>
      className?: string
    }
    ```
  - `status === 'approval-requested'`：卡片顶部 `IconShield`（或 `IconAlertTriangle`）+ `Badge variant="warning"`（含文字，不只靠颜色）；渲染 `title` / `description` / `command`（`<pre>` 等宽只读）/ `details` + 按钮组：`Button` 主按钮 `approve`（`variant="primary"`、`size="sm"`）、可选 `alwaysApprove`（`variant="secondary"`）、`deny`（`variant="danger-text"`）。
  - `status !== 'approval-requested'`：按钮整组替换为回执行（`Badge` + 对应 `labels.*Receipt` 文案），防止重复点击已失效按钮；`title` / `description` / `command` / `details` 保留可见便于事后审计。
  - **焦点语义（重点单测）**：
    - 用户点击卡片内按钮导致按钮卸载时，在 `onClick` 中先置 `pendingFocusRef.current = true` 再调回调；`useEffect` 监听到 `status` 离开 `'approval-requested'` 且 `pendingFocusRef.current === true` 时，聚焦回执容器（`tabIndex={-1}` + `ref.focus()`）并复位 flag。
    - 若 `status` 变化来自外部流式推送（用户焦点在输入框里打字），flag 为 false，**绝不抢**输入框焦点。
    - 点击按钮但 `status` 未变化（消费方尚未回写）时，不移动焦点，flag 保持或由后续 status 离开时消费。
  - 颜色只用语义 token，类名字面量，不新增图标，零新增运行时依赖；`className` 只追加布局类。
  - 测试覆盖：request 态按钮组（含 `onAlwaysApprove` 不传时不渲染）、`command`/`details` 展示、三种回执态按钮组消失且文案正确、点击 `approve`/`alwaysApprove`/`deny` 触发对应回调、用户点击后 status 切回执时焦点移到回执容器、外部切 status 时输入框焦点不被抢、窄屏 `min-w-0` / `break-all` 布局类、`className` 追加。
- **五件套同步**：
  1. `src/index.ts`：导出 `ApprovalCard` 与 `export type { ApprovalCardProps, ApprovalCardLabels, ApprovalStatus }`。
  2. `llms.txt`：在「聊天 UI」分组加 `[ApprovalCard](src/components/ui/ApprovalCard.tsx)` 条目。
  3. `README.md`：组件清单加 `ApprovalCard` 行。
  4. `CHANGELOG.md`：`## Unreleased` 追加新增 `ApprovalCard` 条目（默认值、状态对齐、焦点语义、兼容承诺）。
  5. `docs/src/examples/ApprovalCardExample.tsx`（默认导出、自包含、演示待审批/三种回执/焦点不抢输入框）+ `docs/src/components.ts`「内容与聊天」分组登记 `page('approval-card', 'ApprovalCard', ...)`。
  6. `.nonllis/spec/agent-ui.md`：把 `src/components/ui/ApprovalCard*` 补进 `applies-to`，并补充焦点语义摘要。

## Acceptance Criteria
- [ ] `ApprovalCard` 6 组行为（含焦点两条）全部通过单测；`pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全绿。
- [ ] 五件套齐、`llms.test.ts` 反向锁通过；浏览器核验 `#/components/approval-card` 直达、审批点击与焦点、复制源码、320px 窄屏无横向溢出、浅色/深色可读。
- [ ] 独立只读评审通过并 selective commit 仅提交本任务文件，不 push、不打 tag。

## Non-goals
- 不把审批请求提交到后端（由消费方在 `onApprove` / `onAlwaysApprove` / `onDeny` 中处理）；不持久化 `alwaysApprove` 偏好。
- 不在 `ApprovalCard` 内绑死 `ToolCall`（两者独立可用，消费方把 `ApprovalCard` 放进 `ToolCall` 的 `children` 或消息流独立块）。
- 不做多步问卷表单；不新增图标或运行时依赖。
