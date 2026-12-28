# AI Agent 组件迭代 Step 5：Message、MessageList 与 useStickToBottom 调整

## Goal
理顺 `useStickToBottom`（流式自动跟随默认 `'auto'`、手动 `stick(behavior?)`、响应式 `onStuckChange`），并新增 `Message` 消息壳与 `MessageList` 滚动列表壳（含「回到底部」悬浮按钮与 `empty` 插槽）；完成五件套与文档示例。

## Requirements
- **调整 `src/hooks/useStickToBottom.ts` + `src/hooks/useStickToBottom.test.tsx`**（按已拍板的「不保留归档消费方兼容」策略理顺，不留旧行为 shim）：
  - `UseStickToBottomOptions` 新增 `behavior?: ScrollBehavior`（默认 `'auto'`，用于挂载与 `deps` 变化时的自动跟随，避免 50ms 流式追加连续触发 `smooth` 追赶滞后）与 `onStuckChange?: (stuck: boolean) => void`（仅在跟随布尔值翻转时调用）。
  - `StickToBottomApi.stick(behavior?: ScrollBehavior): void`：手动贴底可传 `'smooth'`；缺省用 `options.behavior ?? 'auto'`；从非跟随切回跟随时触发 `onStuckChange(true)`。
  - `isNearBottom`、`threshold`（默认 24）、`deps` 长度恒定约束保持不变；顺手把 JSDoc 中「行为对齐 zhiyu MessageList」等过期来源注释改成直接描述自身行为。
  - 测试按新行为直接重写/更新：默认 `'auto'`、自定义 `behavior`、`stick('smooth')`、`onStuckChange` 只在翻转时触发、`isNearBottom` 与阈值判定保持。
- **新建 `src/components/ui/Message.tsx` + `Message.test.tsx`**：
  - `MessageProps`：`from: 'user' | 'assistant' | 'system'`（用 `from` 不用 `role`，避免与 `HTMLAttributes['role']` 冲突）、`children: ReactNode`、`header?: ReactNode`、`actions?: ReactNode`、`className?: string`。
  - 布局：`user` 靠右限宽气泡（`bg-accent-soft` + `rounded-lg` + `max-w-[85%]`），`assistant` 通栏左对齐不限窄宽（表格/代码块不被气泡挤压），`system` 居中弱提示（`text-xs text-fg-muted`）；`header` 在正文上方，`actions` 在正文下方且键盘可达；纯 div 不加多余 `role`；`data-from={from}` 供样式/测试定位；颜色只用语义 token、类名字面量。
- **新建 `src/components/ui/MessageList.tsx` + `MessageList.test.tsx`**：
  - `MessageListLabels { scrollToBottom: string }`（默认 `'回到底部'`）。
  - `MessageListProps`：`children`、`deps?: readonly unknown[]`、`threshold?: number`（默认 24）、`empty?: ReactNode`、`className?: string`、`labels?: Partial<MessageListLabels>`、`'aria-label'?: string`。
  - 内部 `const [stuck, setStuck] = useState(true)`，调用 `useStickToBottom({ threshold, deps, behavior: 'auto', onStuckChange: setStuck })`；滚动容器 `role="log"` + `aria-label`（默认 `'消息列表'`）+ `overflow-y-auto`；`deps` 长度须在渲染间恒定写进 JSDoc。
  - `stuck === false` 时右下角悬浮 `Button`（`variant="secondary"`、`size="sm"`）显示 `labels.scrollToBottom`，点击调 `stick('smooth')` 恢复跟随；空列表渲染 `empty` 插槽（不传则仅空容器）。
  - 测试：`role="log"` 与 `aria-label`、`empty` 插槽、悬浮按钮显隐与点击调用 `stick('smooth')`（通过 mock `Element.prototype.scrollTo` 断言 `behavior: 'smooth'`）、`labels.scrollToBottom` 覆盖、`deps` 变化跟随。
- **五件套同步**：
  1. `src/index.ts`：导出 `Message`、`MessageList` 与对应 `export type`。
  2. `llms.txt`：更新 `[useStickToBottom / isNearBottom]` 条目，新增 `[Message]`、`[MessageList]` 条目。
  3. `README.md`：更新 `useStickToBottom` 行，新增 `Message` / `MessageList` 行。
  4. `CHANGELOG.md`：`## Unreleased` 写明 `useStickToBottom` 默认行为变更（破坏性/升级说明）与新增 `Message` / `MessageList`。
  5. `docs/src/examples/MessageExample.tsx`、`docs/src/examples/MessageListExample.tsx`（默认导出、自包含）+ `docs/src/components.ts` 登记 `page('message', 'Message', ...)`、`page('message-list', 'MessageList', ...)`。
  6. `.nonllis/spec/agent-ui.md`：把 `src/components/ui/Message*`、`src/components/ui/MessageList*` 补进 `applies-to`，并补充 `useStickToBottom` 现行契约摘要。

## Acceptance Criteria
- [ ] `useStickToBottom` 新行为与 `Message` / `MessageList` 全部通过单测；`pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全绿。
- [ ] 五件套齐、`llms.test.ts` 反向锁通过；浏览器核验 `#/components/message` 与 `#/components/message-list` 直达、滚动与「回到底部」交互、复制源码、320px 窄屏无横向溢出、浅色/深色可读。
- [ ] 独立只读评审通过并 selective commit 仅提交本任务文件，不 push、不打 tag。

## Non-goals
- 不做消息气泡内的 Markdown 渲染（由调用方在 `children` 中组合 `Markdown`）；不内置复制/重试按钮实现（`actions` 由调用方传入）。
- 不引入新运行时依赖、不新增图标、不改 `Markdown` / `ChatComposer` 或 Step 2 状态机。
