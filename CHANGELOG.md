# Changelog

本包遵循语义化版本；通过 git tag（`vX.Y.Z`）分发，不发 npm registry。

## Unreleased

## 0.13.0（2026-12-30）

- 语义令牌新增四档表面投影（非破坏性，既有令牌取值与 6 / 8 / 12px 圆角档位一字不改）：`:root` 与 `.dark` 各自新增 `--elevation-inset` / `--elevation-card` / `--elevation-raised` / `--elevation-float`，经 `@theme inline` 映射为 `shadow-inset` / `shadow-card` / `shadow-raised` / `shadow-float`，随明暗与四套内置配色自动适配；新增 `src/theme/elevation.test.ts` 锁定原令牌取值与投影映射。
- 全量组件表面层次升级（公开 API、ARIA、键盘行为与既有类名契约不变）：卡片与工具条 `shadow-sm → shadow-card`，强调卡 / Toast / 列设置面板使用 `shadow-raised`，对话框与各类弹层 `shadow-lg|xl → shadow-float`，内凹轨道 / 聚焦输入 / 详情井使用 `shadow-inset`，实心与悬停按钮增加柔和接触影；同步更新组件测试断言与 `.nonllis/spec/theme-palettes.md`。

## 0.12.0（2026-12-29）

- `ChatComposer` 新增可选属性 `hasAttachments`（默认 `false`）。有可发送附件时传入 `true`，正文为空或只有空白时也能点击发送或按 Enter 提交。此时组件调用 `onSubmit('')`，附件由调用方读取和清理。
- 新增 `ThemePaletteSelect` 主题配色选择器与 `CustomPaletteDialog` 自定义配色编辑弹层（纯新增非破坏，零新增依赖与 CSS 文件）：`ThemePaletteSelect` 提供内置预设下拉（色点与预设 `tokens.css` `--accent` 同步锁）、编辑入口按钮、非 fixed 内联存储提示与内置编排弹层，`themeStorageKey`（默认 `'theme'`）与 `paletteStorageKey`（默认 `'theme-palettes'`）可配；`CustomPaletteDialog` 基于 `AppDialog` 支持浅色/深色独立草稿、对比度校验、局部 CSS 变量预览与 `labels` 覆盖，每次 `open` 假→真自动恢复已保存草稿（无需外部 `key`），并在关闭后把焦点还给打开者。同步导出 `ThemePaletteSelectProps`、`ThemePaletteSelectLabels`、`CustomPaletteDialogProps`、`CustomPaletteDialogLabels` 与类型 `ThemeActivePalette`；文档站页头改为直接使用包内 `ThemePaletteSelect` 并移除原 docs 重复实现。
- 新增 `InlineCitation` 行内引用气泡（纯新增非破坏）：复用 `SourceItem`、`safeHref` 与包内已安装的 Radix Popover（零新增依赖），触发器小胶囊支持 `label` > `index` 序号（0 基，显示 `[index + 1]`）> 首来源域名/标题的文案优先级与多来源 `+N` 后缀；浮层展示标题/域名/两行摘要/作者与日期，`labels` 逐键浅合并，受控 `open` / 非受控 `defaultOpen` 均支持，非法 URL（`javascript:`、`data:` 等）降级纯文本不渲染 `<a>`；同步导出 `InlineCitationProps`、`InlineCitationLabels` 与文档站示例页。
- `Markdown` 新增可选 `citations?: readonly SourceItem[]`（非破坏新增）：传入非空数组时正文 `[n]`（1 基映射 `citations[n - 1]`，仅无前导零且在范围内的安全整数）自动渲染为 `InlineCitation`，跳过 `code` / `pre` / `a` 子树，`[0]`、`[01]`、越界与半截 `[1` 保持原文；不传或空数组时渲染行为不变。
- 优化 `ToastProvider` 消息堆叠动效与折叠层次（非破坏性，公开 API 不变）：新增堆叠入场位移/透明度过渡与阴影渐入；折叠态改为轨道高度过渡并露出后两层边缘，移除旧的额外 `h-2` 占位条；「展开/收起 N 条消息」按钮固定在堆叠外侧（顶部位置在堆叠上方、底部位置在下方），展开时位置固定不跳动、箭头指向展开方向；非首层卡片折叠时禁用指针交互且不渲染操作按钮。文档站「连续发送 5 条」示例改为按 420ms 间隔逐条弹出并清理定时器，便于观察堆叠动效。
- 文档补全：`README.md` 组件清单补登此前漏登的 12 个导出组件（`DataTable`、`Pagination`、`EmptyState`、`Checkbox`、`RadioGroup`/`RadioGroupItem`、`Banner`、`StatusDot`、`FormField`、`PageHeader`、`FilterBar`、`MoneyInput`、`QuantityInput`）并完善 `ToastProvider` 展开说明；`llms.txt` 与 `src/index.ts` 注释的图标数量修正为 37，名单补入 `IconArrowUp`、`IconStop`。

## 0.11.0（2026-12-28）

**破坏性变更与升级说明（AI Agent 组件迭代）**

本版本为 pre-1.0 minor，按约定允许破坏性改进，不为已归档消费方保留旧 API shim 或双轨实现。升级时需关注三处接口变化：

1. `createChatStreamReducer` / `ChatStreamState` 由 `content` / `reasoning` / `tools` 平行三桶改为有序 `parts: ChatPart[]`（`text` / `reasoning` / `tool`，确定性 `id`），`assistantMessageId` 改为 `messageId`；删除 `ToolInvocation` 三态与 `done.content` / `done.reasoning` 全量覆盖字段。tool 事件 `phase` 改为 `'input-start' | 'input-delta' | 'input-end' | 'output' | 'error' | 'approval'`，新增 `flush-before-structural-event` 不变量；用 `groupChatParts` 分组渲染。
2. `ToolCallStatus` 统一为 6 态（`input-streaming` / `running` / `approval-requested` / `denied` / `done` / `error`），`ToolCall`、`ApprovalCard`（`ApprovalStatus` 为其四态子集）与 tool part 共用同一类型，无适配函数。
3. `useStickToBottom` 自动跟随默认 `behavior` 由 `'smooth'` 改为 `'auto'`；`stick(behavior?)` 可传 `'smooth'` 获得平滑贴底；新增 `onStuckChange` 提供响应式跟随态。

新增 `AgentSteps` 计划/步骤列表（AI Agent 组件迭代 Step 7，纯新增，不影响任何既有组件）：

- 以显式 `status` 数组（`pending` / `active` / `done` / `error` / `cancelled`）统一覆盖 Plan、Todo 与队列场景，纯受控 `items`；5 态复用 `IconCheck` / `IconX` / `IconClock` 与 `animate-pulse` 圆点，并配可读状态文案（不只靠颜色），`statusLabels` 逐键浅合并
- 头部标题（默认「执行计划」）+ `role=progressbar` 进度条；进度口径写死为「分母排除 cancelled、分子只算 done」，`total=0` 不渲染 progressbar
- `maxVisible` 超出时显示前 N 条、其余放进 `Disclosure` 折叠（`expandRemaining(hiddenCount)` / `collapseRemaining` 文案可覆盖）
- 零新增运行时依赖；同步导出、`llms.txt`、README 与文档站 `AgentSteps` 示例

新增 `ApprovalCard` 人工审批与回执卡（AI Agent 组件迭代 Step 6，纯新增，不影响任何既有组件）：

- `ApprovalStatus = 'approval-requested' | 'running' | 'done' | 'denied'` 与 `ToolCallStatus` 对应成员逐字一致，tool part 状态可直接传入（无状态映射适配器）；默认文案简体中文（`title`「执行确认」/`approve`「允许本次」/`alwaysApprove`「总是允许」/`deny`「拒绝」及四种回执文案），`labels` 可逐键覆盖
- `approval-requested` 态显示 `IconShield` + `Badge warning`、标题/说明/等宽 `command` / `details` 与按钮组（`onAlwaysApprove` 不传则不渲染）；其余状态按钮整组替换为 `Badge` + 回执文案，详情与命令保留可见便于审计
- 焦点语义：用户点击卡片内按钮导致状态离开 request 时，焦点移到回执容器（`tabIndex=-1`）；外部流式推送导致的状态变化不抢输入框焦点
- 零新增运行时依赖；同步导出、`llms.txt`、README 与文档站 `ApprovalCard` 示例

调整 `useStickToBottom` 并新增 `Message` / `MessageList` 消息壳（AI Agent 组件迭代 Step 5）：

- **破坏性变更 / 升级说明**：`useStickToBottom` 自动跟随默认 `behavior` 由 `'smooth'` 改为 `'auto'`（避免 50ms 流式追加连续 smooth 追赶滞后）；`stick(behavior?: ScrollBehavior)` 新增可选参数（缺省同 `options.behavior ?? 'auto'`，手动平滑贴底请传 `stick('smooth')`）；新增 `onStuckChange?: (stuck: boolean) => void` 在跟随布尔值翻转时回调，供响应式按钮显隐；`isNearBottom` / `threshold` / `deps` 约定不变。不为已归档消费方保留旧默认行为 shim
- 新增 `Message`：`from: 'user' | 'assistant' | 'system'`（用 from 不用 role），user 靠右限宽气泡、assistant 通栏不限窄宽、system 居中弱提示，`header` / `actions` 插槽，纯 div 不加多余 role
- 新增 `MessageList`：滚动容器 `role="log"` + `aria-label`（默认「消息列表」），`deps` / `threshold` / `empty` / `labels`；未贴底时右下角悬浮 `Button`（默认「回到底部」），点击 `stick('smooth')` 恢复跟随
- 零新增运行时依赖；同步导出、`llms.txt`、README 与文档站 `Message` / `MessageList` 示例

新增 `Reasoning` 思考过程折叠块（AI Agent 组件迭代 Step 4，纯新增，不影响任何既有组件）：

- 基于 `Disclosure` + `IconBrain`，正文由调用方组合（`children`），`variant` 默认 `plain`，`labels` 默认 `streaming: '正在思考…'` / `idle: '思考过程'`，`formatDuration` 默认 `已思考 ${s} 秒`
- 「用户操作优先」状态机：`isStreaming` false→true 自动展开一次；true→false 仅对本次自动展开的块延迟 `autoCloseDelay`（默认 1000ms）收起；用户手动折叠立即取消待执行自动收起并停止后续自动改动；受控 `open` 时组件不私自改状态，仅通过 `onOpenChange` 发出自动展开/收起请求
- `duration` 外部传入优先，否则在 streaming 期间按秒计时并在流结束后保留；卸载或流重启时清理定时器
- 零新增运行时依赖；同步导出、`llms.txt`、README 与文档站 `Reasoning` 示例

新增 `ToolCall` 工具调用卡（AI Agent 组件迭代 Step 3，纯新增，不影响任何既有组件）：

- `status` 直接共用 Step 2 的 `ToolCallStatus` 6 态（`input-streaming` / `running` / `approval-requested` / `denied` / `done` / `error`），不定义第二套枚举、不写适配函数；`Badge` dot + 中文状态文案（accent / warning / success / neutral / danger 映射），`labels.statusLabels` 逐键浅合并
- 基于 `Disclosure variant="card"`，受控 `open` / 非受控 `defaultOpen`（默认 false）、`onOpenChange`、`summary` 折叠行摘要 chip；`input-streaming` 原样渲染 `inputText` 原始片段（不二次 `JSON.stringify`，空时显示「参数生成中…」），`input` / `done.output` 走 `JsonView`，`errorText` 走 `role=alert` 错误块，`children` 可替换默认 body
- 零新增运行时依赖；同步导出、`llms.txt`、README 与文档站 `ToolCall` 示例

**破坏性变更：聊天流式状态机改为有序 `parts` 模型（AI Agent 组件迭代 Step 2）**

原地重写 `src/chat/streamReducer.ts`，不保留旧 API shim 或双轨实现；升级时需按新事件契约接入：

- `ChatStreamState` 由 `content` / `reasoning` / `tools` 平行字段改为有序 `parts: ChatPart[]`（`text` / `reasoning` / `tool`，各带由 `seq` 确定性生成的 `id`）+ `pending` + `seq` + `status` + 可选 `messageId` / `errorText`；`assistantMessageId` 统一改名为 `messageId`
- 删除 `ToolInvocation` 三态与 `done.content` / `done.reasoning` 全量覆盖字段；新增共享 6 态 `ToolCallStatus`（`input-streaming` / `running` / `approval-requested` / `denied` / `done` / `error`）与 `ChatPart` / `TextPart` / `ReasoningPart` / `ToolPart` 类型导出
- `tool` 事件 `phase` 改为 `'input-start' | 'input-delta' | 'input-end' | 'output' | 'error' | 'approval'`；参数流经 `inputText` 累积，不在半截 JSON 上解析；`approval.approved` 为 `undefined` / `true` / `false` 分别映射 `approval-requested` / `running` / `denied`
- 新增 `flush-before-structural-event` 不变量：任何 tool / done / error 事件前先冲刷 `pending` 到末尾同类型 part（类型不同则新开 part），保证「思考 → 工具 → 正文」交错顺序不丢失；终态生命周期不变（`done` / `error` 删桶，`finalize` 取终态快照并把未终结工具标 error「已中断」）
- 新增纯分组函数 `groupChatParts` / `ChatPartGroup`：按连续相邻同类分组，汇总 `group-tool` 的 `active` / `hasError`；全量测试按新契约重写，零新运行时依赖

新增 `Sources` 与 `safeHref`（AI Agent 组件迭代 Step 1，纯新增，不影响任何既有组件）：

- `Sources`：基于 `Disclosure` 的可折叠引用来源列表，受控 `open` / 非受控 `defaultOpen`（默认 false）、`onOpenChange`、`labels.trigger`（默认 `参考来源（n）`）、`className`；`sources=[]` 返回 `null`；`SourceItem` 支持 `title` / `url` / `domain` / `snippet` / `author` / `publishedAt`，未传 `domain` 时从合法 http(s) 链接提取并去掉 `www.`，`snippet` 两行截断
- `safeHref`：零依赖 URL 白名单纯函数，仅放行 `http:` / `https:` / `mailto:` 与站内相对路径（含 `//host`），拦截 `javascript:` / `data:` / `vbscript:` 及大小写、前导空白、控制字符绕过；`Sources` 对所有链接过该函数，非法 URL 降级为纯文本（不渲染 `<a>`），外链固定 `target="_blank" rel="noopener noreferrer"`
- 不引入新运行时依赖；同步导出、`llms.txt`、README 与文档站 `Sources` 示例

增强 `DatePicker` / `CalendarPanel` 的无障碍、键盘与选择能力（借鉴 react-day-picker 设计，零新增日期库依赖，向后兼容）。

- P0 无障碍：月历改为 `table[role=grid]` / `td[role=gridcell][aria-selected]` / `th[scope=col]`，月份标题为 live region；日期按钮保留 `aria-label="yyyy年m月d日"` 与原生 `disabled`，新增 `data-day` / `data-selected` / `data-today` / `data-disabled` / `data-outside` / `data-range-*` / `data-modifiers`
- P0 键盘：roving tabindex + 打开聚焦（选中日 > 今天 > 首个可选日）；←/→ 天、↑/↓ 周、Shift+←/→ 月、Shift+↑/↓ 年、PageUp/PageDown 月、Shift+PageUp/PageDown 年、Home/End 周首尾；跳过禁用/隐藏日，跨月自动翻页
- P0 新增可选 props：`today`、`month` / `defaultMonth`（`initialMonth` 兼容保留）、`onMonthChange`、`startMonth` / `endMonth`、`captionLayout: 'label' | 'dropdown'`、`autoFocus`（弹层默认聚焦日期格）；非受控面板外部 `value` 变化时跟随到对应月份
- P1 选择模式：`DatePicker` / `CalendarPanel` 支持判别联合 `mode: 'single' | 'range' | 'multiple'`；range 用 `DateRange = { from: string; to: string }`（`''` 未选，`addToRange` 状态机，区间完成时弹层收起），multiple 用升序 `string[]`（弹层保持打开）；原单日 `value/onChange` 契约不变
- P1 日期匹配：`disabledDates` / `hiddenDates` / `modifiers` 共用 `DateMatcher`（boolean / 单日串 / 日期串数组 / `{ before, after, from, to, dayOfWeek }` / 函数），与 `min` / `max` 叠加；`renderDay`、`footer`、`showOutsideDays`、`weekStartsOn` 可选
- 新增纯函数导出：`addMonthsInput` / `addYearsInput` / `endOfWeekInput` / `dayOfWeekInput`；`src/utils/dateSelection.ts`（`EMPTY_RANGE` / `addToRange` / `isInRange` / `getRangePosition` / `toggleDate`）与 `src/utils/dateMatcher.ts`（`matchesDate`）
- 文档：`docs` DatePicker 示例新增范围、多选、禁用周末与已占用标记、下拉跳转演示

新增自定义配色。浅色和深色可各自编辑主色、页面背景及卡片背景，预览后独立保存。
组件库生成并校验文字、边框、选中态和焦点色，展示站在首屏恢复保存的自定义选择。

新增主题配色。`tokens.css` 提供默认紫、海蓝、松绿、暖橙的浅色与深色预设。
`useThemePalette` 独立保存两套选择，`applyStoredPalettes` 在应用加载前恢复配色，组件展示站可从页头切换。

新增 `SegmentedControl` / `SegmentedControlItem` 分段单选器（通用件，不绑定主题）。

- 语义：Radix `RadioGroup` 薄封装，`role=radiogroup` / `role=radio` + `aria-checked`；←/→ 漫游即选由 Radix roving focus 承担，库内不自建 keydown
- 受控优先：`value` + `onValueChange`；不传 `value` 时 Radix 原生 `defaultValue` 非受控（Android 侧只做受控，属既有纪律）
- 段内容：`icon` + `children` = 图标+文案；仅 `children` = 纯文案；仅 `icon` = 纯图标，此时必须给 `aria-label` / `aria-labelledby`，缺失时 `import.meta.env.DEV` 下 `console.warn`（生产静默）
- 视觉（照参考截图）：容器 `bg-sidebar` 内凹底 + `border-border` + `p-0.5`；未选段 `text-fg-muted` 透明边框；选中段凸起 `bg-surface` + `border-border-strong` + `text-fg`。**不使用 accent 染色**——与 `Tabs` 的「accent 实心胶囊」刻意区分：切内容面板用 `Tabs`，选一个取值用本组件
- 边框常驻且未选为透明（避免选中时多出 1px 抖动）；无 `fullWidth` 等宽铺满（Android 侧 M3 `SegmentedButton` 无法取行内 weight，双端会分叉，需要时由外层布局解决）
- 兼容性：纯新增，不改任何既有组件；`orientation` 固定 horizontal 不对外开放

新增 `FileUpload` 文件选择/拖拽组件（参考 react-dropzone，零上传传输与零新依赖）：点击/键盘/拖拽、`accept` / `maxSize` / `maxFiles` / `validator`、拒绝原因与自定义提示、已选列表与移除、受控 `value` + 非受控 `defaultValue`、`onDrop(accepted, rejections)`；非文件拖放不被吞掉、reject 态 `dropEffect='copy'`、`input.value` 重置与 `FormData` 边界均已处理。

增强 `ToastProvider` / `useToast`：支持六种位置（默认 `top-center`）、鼠标/触屏左右滑动关闭（可 `swipeToDismiss={false}` 关闭）、可展开消息堆叠、操作按钮与 `promise` 异步原位反馈。

`DataTable` 接入 TanStack Table v9 并完成 P0–P2 多阶段增强：本地排序/计算列/自动分页、跨页行选择与工具栏批量操作、全局搜索/列筛选/列显隐、固定表头与列/密度切换/行详情、列宽调整与列序保存偏好、多列排序/分组表头/树形行/分组汇总、虚拟滚动与单元格编辑。

新增全链路 Agent 聊天示例 `#/components/agent-chat`：真实的 `createChatStreamReducer` + `groupChatParts` 驱动「思考 → 工具 → 人工审批 → Markdown → 引用」，README 同步补充「Agent 聊天组合示例」说明 UI 组件与消费方状态的职责边界。

## 0.10.0（2026-12-13）

ChatComposer 新增框内附件插槽 `attachments`、粘贴/拖放透传回调 `onPaste` / `onDrop`、accessory 宽度
`accessoryWidth`：纯新增，向后兼容，一个都不传时类串与 DOM 与 0.9.0 逐字一致。

- 新增可选的 `attachments?: ReactNode`：渲染在 relative 容器的**第一个子节点**、textarea 之前，
  容器固定为 `<div data-slot="attachments" class="flex flex-wrap gap-1 px-3 pt-2">`（`px-3` / `pt-2` 与
  textarea 内边距对齐），消费方往里放附件 chip 条；容器处在正常流中，靠内容把外层容器撑高，
  因此 textarea 自身的高度数学（`ROW_PX` / `CHROME_PX`、`pb-10`、min-h / max-h 查表）完全不变；
  falsy 时不渲染容器，relative 的子节点数与 0.9.0 相同
- 新增可选的 `onPaste?: (event: ClipboardEvent<HTMLTextAreaElement>) => void`：透传给原生 textarea
  （`Textarea` 的 `...rest`），消费方在回调里 `preventDefault()` 即可阻止原生粘贴、改由自己处理
  剪贴板里的图片/文件；不传时不挂监听（0.9.0 行为）
- 新增可选的 `onDrop?: (event: DragEvent<HTMLTextAreaElement>) => void`：语义同 `onPaste`，用于接管拖入的文件
- 与 `textareaProps` 同名属性的调用顺序已定义：`onPaste` / `onDrop` prop 与 `textareaProps.onPaste` /
  `textareaProps.onDrop` 同时存在时**两者都调用，显式 prop 先**（先给新 API 一次 `preventDefault()` 的机会，
  旧写法继续生效，升级不用改写）；只有 `textareaProps` 一侧时原样透传单个函数、只调一次
- 新增可选的 `accessoryWidth?: number`（默认 32）：`accessory` 存在时 textarea 的 `paddingRight`
  = 48 + `accessoryWidth` px（48px 是插槽 `right-12` 占用的固定部分）。Tailwind 类名必须是字面量
  （kit 无 tailwind-merge，靠扫源码发现类名），因此只登记三个档位，其他值走内联 `style.paddingRight`
  （与 `minRows` / `maxRows` 越界走内联 `minHeight` 同一模式）：

  | `accessoryWidth` | 类名 | 实际 `paddingRight` |
  |---|---|---|
  | 32（默认） | `pr-20` | 80px —— 与 0.9.0 逐字一致 |
  | 64 | `pr-28` | 112px |
  | 96 | `pr-36` | 144px |
  | 其他（如 50） | 无 `pr-*` 档位类 | 48 + 50 = 98px（内联） |

- `accessory` 为 falsy 时 `accessoryWidth` 被忽略，仍 `pr-12`；`ACCESSORY_SLOT_CLASS`
  （`absolute bottom-2 right-12 flex items-center`）不变——插槽自身宽度由内容决定，kit 只负责给文本留内距
- 兼容性：props 全部可选且默认值即 0.9.0 行为；现有消费方（zhiyu / nontica 等）升级无感知，
  唯一可见差异是新 prop 被使用时新增的 DOM 节点与内距

## 0.9.0（2026-12-13）

ChatComposer 新增框内附属插槽 `accessory`：纯新增、向后兼容，不传时类串与 DOM 与 0.8.0 一致。

- 新增可选的 `accessory?: ReactNode`：渲染在输入框内右下角、发送/停止按钮的左侧（如上下文使用率圆环）；
  定位容器为 `absolute bottom-2 right-12 flex items-center`（`right-12` = 48px，正好是按钮
  `right-2 + size-8` 的左边缘，两者之间不留空隙）；不使用 z-index，插槽在 DOM 中位于按钮之前，
  按钮靠后自然覆盖其上；`accessory` 为 falsy 时不渲染该容器
- textarea 右侧内距改为按有无 accessory 查表：无 accessory → `pr-12`（与 0.8.0 相同）；
  有 accessory → `pr-20`（80px = 插槽右起 48px + 32px 插槽宽），文本不会被插槽压住
- `pb-10` 保持不变：高度公式 `CHROME_PX = 50` 已把 pt 8 + pb 40 + border 2 写死进 min/max 高度查表，
  改 pb 会导致 `min-h-*` / `max-h-*` 与真实高度错位
- 兼容性：仅新增可选 prop；`minRows` / `maxRows` / `hint` / `labels` / `textareaProps` 的行为与顺序不变；
  不传 `accessory` 时渲染出的类名与 DOM 结构与 0.8.0 完全相同，现有消费方升级无感知
- 约束：插槽按 32px 宽预留内距，消费方须自行把 accessory 宽度限制在 `size-8`（32px）以内，
  超出部分会压到输入文本，由消费方负责

## 0.8.0（2026-12-04）

ChatComposer 布局改版：发送/停止按钮从框外文字按钮嵌入输入框内部右下角，输入框 2 行起步自适应到 5 行。

- 布局变化：按钮从「框外右侧文字按钮（`flex items-start gap-2`）」改为「输入框内部右下角圆形图标按钮」——↑ 箭头 = 发送、■ 方块 = 停止，无可见文字；aria-label 仍为 `labels.send` / `labels.stop`（默认「发送」/「停止」），读屏与 `getByRole('button', { name })` 查询不受影响
- 新增 `minRows` / `maxRows` props（默认 2 / 5）：高度经 `field-sizing: content` 随内容自适应，`minRows` 起步、超过 `maxRows` 后内部滚动；1–12 行档位查表（`min-h-[…]` / `max-h-[…]` 类字面量），越界走内联 `style` 像素（公式 `px = 20×行数 + 50`，行高以 dense text-sm 20px 为准）
- 自适应依赖 `field-sizing: content`（Chromium 123+）；消费方均为 Electron（Chromium ≥ 123）；不支持的旧浏览器回退为 `rows`（minRows 行）的固定 `min-h` 高度 + 内部滚动，不会自动长高
- `labels.send` / `labels.stop` 语义变化：从按钮可见文案变为按钮的无障碍名称（aria-label）
- `textareaProps.className` 覆盖内置 `min-h-*` / `max-h-*` 不保证生效（本包无 tailwind-merge，同前缀胜者由样式表顺序决定）；要改输入框高度请传 `minRows` / `maxRows`
- 兼容性：props 全部向后兼容，zhiyu / nontica 现有调用无需改动；视觉上聊天框变为「2 行起、按钮框内」，消费方升级即生效

## 0.7.1（2026-12-04）

修复：`Button` 在 flex 行内被压缩、CJK 文案断成两行（如「选择目录…」）。

- `Button` 基类补齐 `inline-flex items-center justify-center shrink-0 whitespace-nowrap`
  （与 `IconButton` 既定做法对齐）——作为 flex item 不再被压缩到比文案窄，
  中文等 CJK 文案不再断成两行；`justify-center` 保持与原生按钮文字居中一致，
  调用方传 `w-full` 不受影响
- `shrink-0` 与 `whitespace-nowrap` 必须成对：只 nowrap 不 shrink-0，按钮被压扁、
  文字溢出边框；只 shrink-0 不 nowrap，文案仍可断行
- loading spinner 对齐改造：按钮基类加 `gap-1.5`，spinner 去掉手工维护的
  `mr-1.5` 与 `align-[-2px]`，视觉结果不变（spinner 在文案左侧、垂直居中）
- 兼容性：无 API 变化，消费方无需改动；唯一可见差异是按钮文案不再换行 / 被压扁

## 0.7.0（2026-12-02）

对话框宽度档增量：纯新增、无破坏性变更。

- `AppDialog` 新增 `width="xl"` 档：面板 `w-[80vw]`、上限 `max-w-[1440px]`，用于宽表 /
  多列明细（如采购送货单识别结果）在 `lg`（512px）下横向挤压的场景。
- 宽度类改为「每档一条完整 `w` + `max-w` 类串」查表，`w-[calc(100%-2rem)]` 从面板基类
  移入档位表：`cn` 无 tailwind-merge，同前缀工具类的胜者由样式表顺序决定——实测基类
  的 `calc(100%-2rem)` 会压过后写的 `w-[80vw]`（1440 视口下面板 97.8% 而非 80%），
  `w` 不进表就无法让 `xl` 生效。`sm`/`md`/`lg` 最终类名集合不变，`max-md` 小屏
  bottom sheet 规则不受影响

## 0.6.0（2026-11-27）

聊天 UI 通用件反哺：从 zhiyu 聊天界面抽出 4 件与业务无关的通用件，纯增量无破坏性
变更；全部语义 token 取色，明暗双主题零 `dark:` 分支。

- `Markdown`：Markdown 渲染件（GFM + rehype-highlight 代码高亮 + `streaming` 光标），
  memo 包裹，流式期间只有正在流的消息重解析；排版样式经新子路径
  `@non/ui/markdown.css` 分发，highlight.js 主题 CSS 由消费方自引
- `ChatComposer`：聊天输入件（受控 textarea + 发送/停止按钮 + 可选 hint 行）——
  Enter 提交 trim 后文本、Shift+Enter 换行、IME 合成中与空串不触发；busy 时
  「停止」替换「发送」且 Enter 不触发；`labels` 覆盖文案
- `useStickToBottom` / `isNearBottom`：消息列表跟随滚动 hook（距底 < threshold
  跟随、向上滚暂停、`stick()` 强制恢复）与阈值纯函数，状态全 ref 不触发重渲染
- `createChatStreamReducer`：聊天流式状态机纯 reducer（`reduce` / `flushDue` /
  `finalize`）——按 conversationId 分桶、delta 只进 pending、tool 按 toolCallId
  合并、done / error 终态化；零 React 零订阅，50ms 调度由消费方持有
- 新增子路径 `@non/ui/markdown.css`：`.markdown-body` 排版 + `.streaming-cursor`
- 新增令牌 `--code-bg` / `--code-fg`（`:root` 与 `.dark` 同值，代码块固定暗底）

## 0.5.0（2026-11-10）

回迁配套：补齐「应回迁 / 统一到 Kit」所需的两件小件，纯增量无破坏性变更。

- `InlineCode`：行内代码 chip（soft 底 + 等宽字体 + 紧凑圆角），统一消费方
  提示文案里的命令/键名样式
- `applyStoredTheme(key?)`：零依赖首屏防白闪函数，配合 `@non/ui/theme/preload`
  子路径供 index.html 早期脚本调用，避免为一次主题判断拉起 React 运行时

## 0.4.0（2026-11-10）

通用交互与版式：7 个新组件 + 2 个图标 + 1 个纯函数工具，全部纯增量无破坏性
变更；落地自 wenjin 消费方（`src/renderer/src` 本地自研件反哺）。

- `IconButton`：icon-only 按钮（`Button` 明确不承接的场景）——`aria-label`
  必填、ghost/active/danger 三变体、sm/md 两尺寸、可选 `tooltip` 自动包
  `Tooltip`、默认 `type="button"`
- `NavItem`：导航行——active 态 accent soft + `aria-current="page"`、图标槽、
  默认 `type="button"`
- `Disclosure`：原生 `details/summary` 折叠面板——`summary` + `actions` 槽、
  plain/card 变体、受控 `open`/`onOpenChange` 或非受控 `defaultOpen`
- `ThemeToggle`：主题三态切换按钮（浅色→深色→跟随系统循环），基于
  `useTheme` + `IconButton`，`labels` 可覆盖
- `SplitPane`：可拖拽左右分栏——pointer capture + ←/→/Home/End 键盘调整、
  ratio 钳制在 `[minRatio, maxRatio]`、`role="separator"` + aria 值
- `JsonView`：只读 JSON 查看块——label/tag + 等宽 `pre` 可滚动、序列化失败
  降级 `String(value)`
- `DiffView` + `diffLines`：行级 diff 渲染（红删/绿增/上下文）与零依赖 LCS
  纯函数（公共前后缀裁剪、del 在 add 前），默认最多渲染 300 行
- 新增图标 `IconBrain`、`IconFileText`
- 新增导出类型 `IconButtonVariant` / `IconButtonSize` / `NavItemProps` /
  `DisclosureProps` / `ThemeToggleLabels` / `SplitPaneProps` / `JsonViewProps` /
  `DiffViewProps` / `DiffLine` / `DiffResult`

## 0.3.0（2026-11-10）

数据视图 + 精度敏感输入：8 个新组件，纯增量无破坏性变更；全部语义 token
取色，明暗双主题零 `dark:` 分支；落地自 non-erp 消费方（`frontend/src/components`
的 `erp/` + `ui-ext/` 存量件反哺）。

- `DataTable`：泛型数据表格组装件（`Column<T>` 列配置 + `rowKey`）——骨架屏
  loading + 空态 + 受控排序 + 分页，建在 `Table` / `Pagination` / `EmptyState`
  之上；只组装不持有数据，排序重排与分页取数由消费方依据 `sort` /
  `pagination.onChange` 完成
- `Pagination`：分页条（受控 `page`/`pageSize`/`total` + `onChange(page,pageSize)`）
  ——共 N 条 | 每页 `Select`（`width="auto"`）| 上一页 [5 页窗口] 下一页；切每页
  条数自动回第 1 页、首/末页禁用对应方向、`aria-current="page"`；文案默认简体
  中文，可经 `labels` 覆盖（i18n）
- `EmptyState`：空态占位（图标 + 标题 + 描述 + 动作槽居中纵排），默认 `IconInbox`，
  可注入 `icon`；`DataTable` 空表 fallback 复用
- `PageHeader`：页面头版式（左标题 + 说明 / 右动作槽两端对齐、窄屏换行）
- `FilterBar`：查询条件条（`<form>` 容器 + 重置/查询按钮），回车或点查询触发
  `onSearch`、重置 `type=button` 不提交；文案默认中文，可经 `labels` 覆盖
- `FormField`：表单字段包裹件（label[htmlFor] + 可选必填星号 + 控件 + 错误/提示）；
  `error` 存在时取代 `hint`（`role=alert`）。与「label 由消费方组合」哲学一致，
  是更高一层的成品
- `MoneyInput` / `QuantityInput`：金额/数量输入——聚焦草稿编辑、失焦/回车用
  `Decimal` 归一化到 `precision` 位小数回写（避免浮点误差）、非法字符过滤、
  `allowNegative`；`QuantityInput` 是 `MoneyInput` 的计量精度预设（默认 4 位、
  占位 `0.0000`、不允许负数）。`MoneyInput` 经 `forwardRef` 透传到 `Input`
- 新增依赖 `decimal.js`：精度敏感输入专用
- 新增导出类型 `Column` / `DataTablePagination` / `DataTableProps` /
  `PaginationLabels` / `FilterBarLabels`

## 0.2.8（2026-11-10）

修复：图标在 Tailwind preflight 消费方（svg 被 `display:block`）与混排
文案不在同一行（如 `Button` 内 `<IconPlus/>新建单位` 被挤成两行）。

- `icon()` 工厂给全部图标默认 `inline-block align-[-0.125em]`（同
  `Dot.tsx` 的放置上下文防御约定），调用方 `className` 照常合并追加；
  flex 容器内不受影响

## 0.2.7（2026-11-05）

修复：`TableHead` 表头居中而 `TableCell` 内容左对齐的不一致。

- `TableHead` 基类显式 `text-start`——`th` 的浏览器 UA 默认是
  `text-align: center`（与 `td` 不同），不显式覆盖则表头居中。消费方
  追加 `text-right` 等对齐类时基类经 `TEXT_ALIGN_RE` 守卫让位（本库
  cn 无 tailwind-merge，元素上须只有一条对齐类），右对齐列照常可用

## 0.2.6（2026-11-05）

日期下限场景增量：1 个能力扩展，纯增量无破坏性变更。

- `DatePicker` / `CalendarPanel`：新增可选 `min`（`'yyyy-MM-dd'`）——早于 min 的
  日期格禁用、min 当日可选；与既有 `max` 可组合成闭区间；面板「今天」快捷按钮在
  today 早于 min 时同步禁用。用于「发起生效日」等仅今天及以后可选的场景

## 0.2.5（2026-11-03）

表单增量（动态表单 checkbox 场景）：1 个新组件，纯增量无破坏性变更。

- `Checkbox`：Radix Checkbox 薄封装——受控 checked + onCheckedChange 直接沿用
  Radix 原生签名（含 `'indeterminate'`）；16px 方块、4px 圆角（与
  `RadioGroupItem` 尺寸对齐），选中/半选 accent 实心 + accent-fg 勾/横线；
  label 由消费方以 `label[htmlFor]` 组合，kit 只提供控件本体

## 0.2.4（2026-10-19）

表单增量（动态表单 radio 场景）：1 个新组件，纯增量无破坏性变更。

- `RadioGroup` / `RadioGroupItem`：Radix RadioGroup 薄封装——受控 value +
  onValueChange（radio 语义：点击已选项不触发）、16px 圆圈选中 accent 实心圆点、
  默认纵向堆叠可 className 覆盖；选项行（label 联动）由消费方组合

## 0.2.3（2026-09-29）

单图标增量（tunnl 主题切换）：无组件变更。

- 新增图标 `IconMonitor`（33 个）——主题"跟随系统"指示，与 `IconSun` /
  `IconMoon` 构成三态切换组

## 0.2.2（2026-09-29）

tunnl 桌面壳接入场景增量：2 个新组件 + Toast 扩级，纯增量无破坏性变更；
全部语义 token 取色，明暗双主题零 `dark:` 分支。

- `StatusDot`：8px 三态状态指示点（连通性/健康度）——`state` on=实心
  success / off=实心 fg-subtle / unknown=空心描边；sr-only 文案承载语义
  （状态不单靠颜色/形态区分），悬浮提示由调用方外包 Tooltip。与 `Dot`
  （危险红点，待办提示）互补，不替代
- `Banner`：inline 常驻提示条（页面/区块级，与 toast 瞬时性互补）——
  `tone` info（中性 surface-hover）/ warning / danger（soft 底 + 前置图标），
  warning/danger 走 role=alert、info 走 status
- `ToastProvider` 扩级：`useToast()` 新增 `info`（role=status，fg-subtle
  中性描边 + IconInfo）与 `warning`（role=alert，warning 描边 +
  IconAlertTriangle）；条目点击立即关闭（容器 pointer-events-none，
  条目 pointer-events-auto）
- 新增图标 `IconInfo` / `IconAlertTriangle`（32 个）

## 0.2.1（2026-09-08）

文档级增量，无组件变更：

- 新增 LLM 友好索引 `llms.txt`（仓库根，reka-ui llms.txt 索引层的本地变体）：
  引言（定位与关键纪律）+ 分区块索引（表单 / 看板 / 反馈与浮层 / Provider /
  图标 / 主题 / 工具函数 / 规约），每条「源文件链接 + 一句话 API 摘要」，
  直接链接源码 JSDoc，不做二次搬运的文档层
- `src/test/llms.test.ts` 双向锁：索引死链、或 `src/index.ts` 新增导出未
  登记即 `pnpm test` 失败；文件读取走 `import.meta.glob`（src 随包直出会被
  消费方 tsc 检查，不引入 node 类型依赖）
- `exports` 增 `"./llms.txt"`：消费方 AI agent 可在 node_modules 内直接发现

## 0.2.0（2026-09-08）

数据看板（non-tokens 筹备）场景增量：5 个新组件，纯增量无破坏性变更；
全部语义 token 取色（本轮未新增 token），明暗双主题免 `dark:` 分支。

- `Card`（+ `CardHeader` / `CardTitle` / `CardDescription` / `CardContent` /
  `CardFooter`）：KPI 卡与面板容器统一皮肤（配方归拢自消费方存量手写卡片），
  `variant="highlight"` 为 accent 左边框强调卡
- `Tabs`（+ `TabsList` / `TabsTrigger` / `TabsContent`）：Radix Tabs 薄封装，
  受控 `value` / `onValueChange`（图表粒度切换：小时/天/周/月）；
  分段控件形态，选中 accent 实心胶囊
- `Table`（+ `TableHeader` / `TableBody` / `TableRow` / `TableHead` / `TableCell`）：
  原生语义表格封装；受控表头排序 `sort` / `onSortChange`（同列点击翻转、
  新列默认降序，`initialDirection` 可改升序起始），`aria-sort` + 方向 chevron；
  排序数据重排由消费方完成，组件只管状态交互
- `Badge`：语义色胶囊徽标，5 变体（neutral / accent / success / warning /
  danger，soft 底 + 同语义字色查表），`dot` 前置状态圆点（bg-current 随字色）
- `Switch`：Radix Switch 薄封装，受控 `checked` / `onCheckedChange`，
  轨道 36×20（h-5 w-9）选中 accent 实心
- 新增依赖 `@radix-ui/react-tabs` / `@radix-ui/react-switch`：消费方
  vite.config.ts 的 `optimizeDeps.include` 需相应补两行（README / template 已更新）
- 测试：每组件共置 Vitest；新增 `src/test/theme.tsx` 的 `renderInTheme`
  helper，以「暗色容器下行为与类串同亮色逐字一致」断言锁定零 `dark:` 分支契约

## 0.1.0（2026-09-04）

首个版本：从 work-dispatcher `frontend/src` 抽取。

- 12 个 UI 基础组件 + select-search 内部共享件 + cn，全部携带同目录 Vitest 测试
- 30 个线性描边图标（icons.tsx）
- `useTheme` 主题 hook：localStorage key 参数化（默认 `'theme'`，原仓库默认 `'wd:theme'`），
  light/dark/system 三态语义不变
- 日期纯函数工具（utils/date）
- `tokens.css`：通用语义令牌（明暗两套）+ `@custom-variant dark` + `@theme inline`
  类注册 + 组件配套全局 CSS（弹层动画关键帧、小屏 bottom sheet 媒体查询）；
  业务令牌（`--type-*`）不进包
- template / README 接线加固：`optimizeDeps.exclude` 必须与 `include`（`@radix-ui/*`、
  `react-remove-scroll`）成对出现——否则消费方直接 import radix 时同一包会以预打包
  + .pnpm 散件双实例加载，Radix DismissableLayer 层栈（modal Dialog 的 body
  pointer-events 协调）断裂，dialog 内 Select/Popover 弹层不可点
  （work-dispatcher dogfood E2E 实测回归，09-04 修复）
