# AI Agent 组件迭代 Step 4：Reasoning 思考折叠组件

## Goal
新增 `Reasoning` 思考过程折叠块，复用 `Disclosure` 与 `IconBrain`，以「用户操作优先」的状态机管理流式自动展开/延迟收起与思考耗时展示；完成五件套与文档示例。

## Requirements
- **新建 `src/components/ui/Reasoning.tsx` + `src/components/ui/Reasoning.test.tsx`**：
  - 导出契约：
    ```ts
    export interface ReasoningLabels {
      streaming: string // 默认「正在思考…」
      idle: string      // 默认「思考过程」
    }
    export interface ReasoningProps {
      children: ReactNode
      isStreaming?: boolean       // 默认 false
      open?: boolean
      defaultOpen?: boolean       // 未传时跟随初始 isStreaming
      onOpenChange?: (open: boolean) => void
      autoClose?: boolean         // 默认 true：仅对本次自动展开的块在流结束后延迟收起
      autoCloseDelay?: number     // 默认 1000（ms）
      duration?: number           // 秒；外部传入时优先显示
      formatDuration?: (seconds: number) => string // 默认 s => `已思考 ${s} 秒`
      variant?: 'plain' | 'card'  // 透传 Disclosure，默认 'plain'
      labels?: Partial<ReasoningLabels>
      className?: string
    }
    ```
  - 折叠行 `summary`：`IconBrain`（`aria-hidden`）+ `isStreaming ? labels.streaming : labels.idle` + 可选耗时文案（`formatDuration`）；正文由调用方组合（`children` 透传至 `Disclosure` 内容区）。颜色只用语义 token、类名字面量、不新增图标、零新增运行时依赖。
  - **自动行为核心不变量（测试用 `vi.useFakeTimers()` 逐条锁定）**：
    1. `isStreaming: false → true`：非受控且用户未显式操作过时自动展开一次，并标记 `wasAutoOpened = true`；`isStreaming` 保持 true 期间重复渲染不重复重置用户手动收起操作；挂载时即 `isStreaming=true` 且未传 `defaultOpen` 同样视为本次自动展开（可自动收起）。
    2. `isStreaming: true → false`：仅当 `wasAutoOpened === true` 且 `autoClose === true` 且非受控时，启动 `setTimeout(autoCloseDelay)` 延迟收起；定时器触发后清空 `wasAutoOpened` 并回调 `onOpenChange?.(false)`。
    3. **用户优先**：自动展开后用户手动收起，待执行的自动收起定时器不得再把它打开；延迟等待期间用户手动展开/收起（任何由 `Disclosure` 触发的 `onOpenChange`）立即取消定时器并标记用户已操作，此后不再自动改动展开态。
    4. **受控 `open`**：组件绝不私自改展开状态；`isStreaming: false → true` 时发出 `onOpenChange?.(true)` 自动展开请求，`true → false` 且 `autoClose` 且此前发出过自动展开请求时发出 `onOpenChange?.(false)` 自动收起请求（不持有内部定时器，由父组件决定是否回写与延迟）。
    5. 卸载或 `isStreaming` 再次变为 `true` 时清理待执行的自动收起定时器，不在卸载后 `setState`。
  - **耗时**：`duration` 外部传入时优先显示；未传时仅在 `isStreaming` 为 true 期间用 `Date.now()`（UI 组件 effect 内允许）按秒累加，流结束后保留最后秒数；从未流式过时显示空。`formatDuration` 可覆盖默认文案。
- **五件套同步**：
  1. `src/index.ts`：导出 `Reasoning` 与 `export type { ReasoningProps, ReasoningLabels }`。
  2. `llms.txt`：在「聊天 UI」分组加 `[Reasoning](src/components/ui/Reasoning.tsx)` 条目。
  3. `README.md`：组件清单加 `Reasoning` 行。
  4. `CHANGELOG.md`：`## Unreleased` 追加新增 `Reasoning` 条目（默认值、用户优先/受控语义、兼容承诺）。
  5. `docs/src/examples/ReasoningExample.tsx`（默认导出、自包含、演示自动展开/延迟收起、受控模式、自定义 `formatDuration` 与 `variant="card"`）+ `docs/src/components.ts`「内容与聊天」分组登记 `page('reasoning', 'Reasoning', ...)`。
  6. `.nonllis/spec/agent-ui.md`：把 `src/components/ui/Reasoning*` 补进 `applies-to`。

## Acceptance Criteria
- [ ] `Reasoning` 自动展开/延迟收起、用户优先、受控请求、定时器清理、耗时展示全部通过 `vi.useFakeTimers()` 单测。
- [ ] `pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全绿；五件套齐、`llms.test.ts` 反向锁通过。
- [ ] 浏览器核验 `#/components/reasoning`：直达、折叠交互、复制源码、320px 窄屏无横向溢出、浅色/深色可读。
- [ ] 独立只读评审通过并 selective commit 仅提交本任务文件，不 push、不打 tag。

## Non-goals
- 不内置 Markdown 渲染（正文由调用方传入 `<Markdown>` 或纯文本）；不引入 `ai` 包或流式协议类型。
- 不在 `Disclosure` 的 `<summary>` 内塞按钮；不新增图标或新运行时依赖。
