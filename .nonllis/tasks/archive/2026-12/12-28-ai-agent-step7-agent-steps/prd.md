# AI Agent 组件迭代 Step 7：AgentSteps 计划/步骤列表

## Goal
新增 `AgentSteps` 计划/步骤列表组件，以显式 `status` 数组统一覆盖计划、任务清单与队列场景，含进度条、状态图标与 `maxVisible` 折叠；完成五件套与文档示例。

## Requirements
- **新建 `src/components/ui/AgentSteps.tsx` + `src/components/ui/AgentSteps.test.tsx`**：
  - 导出契约：
    ```ts
    export type AgentStepStatus = 'pending' | 'active' | 'done' | 'error' | 'cancelled'

    export interface AgentStepItem {
      id: string
      title: string
      description?: string
      status: AgentStepStatus
    }

    export interface AgentStepsLabels {
      title: string
      expandRemaining: (hiddenCount: number) => string
      collapseRemaining: string
      statusLabels: Record<AgentStepStatus, string>
    }

    export interface AgentStepsProps {
      items: readonly AgentStepItem[]
      title?: ReactNode                 // 默认 labels.title（「执行计划」）
      maxVisible?: number               // 默认全显；超出时显示前 N 条，其余放进 Disclosure
      labels?: Partial<Omit<AgentStepsLabels, 'statusLabels'>> & {
        statusLabels?: Partial<Record<AgentStepStatus, string>>
      }
      className?: string
    }
    ```
  - 默认文案（简体中文）：`title: '执行计划'`、`expandRemaining: (n) => '展开其余 ${n} 步'`、`collapseRemaining: '收起其余步骤'`、`statusLabels`：`pending: '待执行'`、`active: '进行中'`、`done: '已完成'`、`error: '失败'`、`cancelled: '已取消'`。`statusLabels` 逐键浅合并 `{ ...DEFAULT_STATUS_LABELS, ...labels?.statusLabels }`。
  - 头部显示标题 + `已完成数 / 总数` 计数 + 进度条（`role="progressbar"`、`aria-valuemin={0}`、`aria-valuemax={total}`、`aria-valuenow={done}`、`aria-valuetext`）与内层宽度条（动态百分比走内联 `style`，不用拼接 Tailwind 类名）。
  - **进度计算口径写死**：分母 `total` 排除 `cancelled` 项，分子 `done` 只算 `status === 'done'`（取消的步骤不算未完成债）；`total === 0` 时不渲染 progressbar（避免 `aria-valuemax=0` 除零歧义）。
  - 列表项状态视觉：复用 `IconCheck`（done，`text-success`）、`IconX`（error/cancelled，`text-danger` / `text-fg-subtle`）、`IconClock`（pending，`text-fg-subtle`）、active 用 `animate-pulse` 圆点（`aria-hidden`）；每项旁显示可读状态文案（`statusLabels[status]`），不只靠颜色/图标；`description` 可选渲染；长标题 `min-w-0` 换行或截断防窄屏溢出。
  - `maxVisible`：传入且 `items.length > maxVisible` 时，前 N 条直接显示，其余放进 `Disclosure`（`variant="plain"`），摘要随展开态在 `labels.expandRemaining(hiddenCount)` / `labels.collapseRemaining` 间切换；不传或 `maxVisible >= items.length` 时全显、不渲染 Disclosure。
  - 颜色只用语义 token、类名字面量、不新增图标、零新增运行时依赖；`className` 只追加布局类。
  - 测试覆盖：进度口径（含 cancelled 排除、全 cancelled 边界 `total=0` 无 progressbar）、`aria-*` 属性、5 态图标与文案、状态不只靠颜色、`statusLabels` 单键覆盖、`maxVisible` 展开收起与文案切换、`title` 覆盖、空列表、`description` 展示、`className` 追加。
- **五件套同步**：
  1. `src/index.ts`：导出 `AgentSteps` 与 `export type { AgentStepsProps, AgentStepsLabels, AgentStepItem, AgentStepStatus }`。
  2. `llms.txt`：在「聊天 UI」分组加 `[AgentSteps](src/components/ui/AgentSteps.tsx)` 条目。
  3. `README.md`：组件清单加 `AgentSteps` 行。
  4. `CHANGELOG.md`：`## Unreleased` 追加新增 `AgentSteps` 条目（默认值、进度口径、兼容承诺）。
  5. `docs/src/examples/AgentStepsExample.tsx`（默认导出、自包含、演示 5 态与 `maxVisible` 折叠、动态推进按钮）+ `docs/src/components.ts`「内容与聊天」分组登记 `page('agent-steps', 'AgentSteps', ...)`。
  6. `.nonllis/spec/agent-ui.md`：把 `src/components/ui/AgentSteps*` 补进 `applies-to`。

## Acceptance Criteria
- [ ] `AgentSteps` 进度口径、状态展示、`maxVisible` 折叠与文案覆盖全部通过单测；`pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全绿。
- [ ] 五件套齐、`llms.test.ts` 反向锁通过；浏览器核验 `#/components/agent-steps` 直达、折叠交互、复制源码、320px 窄屏无横向溢出、浅色/深色可读。
- [ ] 独立只读评审通过并 selective commit 仅提交本任务文件，不 push、不打 tag。

## Non-goals
- 不做 `activeIndex` 驱动的单选步骤条；不引入 `ai` / `zod` 或任何新运行时依赖。
- 不在组件内管理步骤执行逻辑或定时器（纯受控 `items`）；不新增图标。
