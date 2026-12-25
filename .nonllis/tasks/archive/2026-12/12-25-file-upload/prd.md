# FileUpload 上传组件（参考 react-dropzone）

Tier: large

## Goal
在 `@non/ui` 中新增零 HTTP 依赖的 `FileUpload` UI 组件，沿用 react-dropzone 的 HTML5 选择/拖拽与拒绝校验思路，提供受控/非受控文件列表、拒绝原因提示与可访问交互，并补齐公开导出、测试、文档站示例与索引。

## Requirements

### 范围
- 新增 `src/components/ui/FileUpload.tsx` 及同目录 `FileUpload.test.tsx`，包含组件与公开类型；纯前端，不发起网络请求，不引入服务端/上传传输逻辑（文件传输由调用方通过 `File[]` 与回调自行完成，对齐参考 README「Not a File Uploader」`/tmp/non-ui-dropzone-ref.RYh8v3/README.md:325`）。
- 交互：点击上传区触发隐藏 `<input type="file">`；键盘 Tab 聚焦按钮后 Enter/Space 打开系统选择器；拖拽进入/悬停/离开/放下（含拖放状态反馈与 document 级 drop 默认行为阻止，避免浏览器直接打开文件）。按 react-dropzone README:351 的 `<label>` 双次弹窗陷阱，根容器使用 `div` + 内部 `button` + 隐藏 `input`，不用 `<label>` 作为根。
- 文件约束：`accept`（MIME、通配符 `image/*`、扩展名 `.pdf`、大小写不敏感且兼容 `.tar.gz` 等复合后缀）、`maxSize`（字节，超限时给出可读大小）、`maxFiles`（超限时按 `too-many-files` 拒绝）、`multiple`（默认 `true`，`false` 时仅首个通过校验的文件替换已有列表、其余候选以 `too-many-files` 拒绝）。
- 拒绝原因与自定义提示：返回 `FileUploadRejection[] { file, errors: FileUploadError[] }`，错误码 `file-invalid-type | file-too-large | too-many-files`；组件内以 `role="alert"` 列表展示文件名与原因；`labels` 覆盖默认中文文案，`getErrorMessage(error, file)` 覆盖单条原因，`validator(file)` 支持自定义同步校验（返回错误文案或 `null`/`undefined`）。
- 已选列表与移除：展示文件名、大小（`B/KB/MB`），每行 `IconButton`（`aria-label` 含文件名）移除单个文件；受控模式 `value`/`onChange`，非受控 `defaultValue`；每次选择后重置原生 input 的 `value` 以便再次选择同一文件（因此不支持原生表单自动提交，调用方以 `File[]` 构造 `FormData`）；移除不触发 `onDrop`，但触发 `onChange`。
- `disabled`：禁用按钮与隐藏 input，忽略拖拽与放下。
- 视觉与无障碍：只用语义 token（`src/tokens.css:30-60` 的 `--surface/--border/--fg/--accent/--danger/--focus` 等），组件零颜色字面量、零 `dark:` 分支；焦点环 `focus-visible:ring-2 focus-visible:ring-focus`；拖拽接受/拒绝态用 `data-*` + 语义色；窄屏（320px）不横向溢出，文件名截断、按钮不挤压。
- 公开导出：`src/index.ts:12-35` 基础组件区导出 `FileUpload`、`FileUploadProps`、`FileUploadLabels`、`FileUploadRejection`、`FileUploadError`、`FileUploadErrorCode`（详见 `design.md`）。
- 文档与索引：`docs/src/examples/FileUploadExample.tsx`（默认导出、可交互：单/多文件切换、accept/maxSize/maxFiles、受控列表与移除、拒绝提示、禁用开关、File[] 摘要），登记 `docs/src/components.ts:31-48` 表单组；`README.md:276` 组件清单增行并补一段用法；`llms.txt:16-27` 表单组增条（`src/test/llms.test.ts` 双向锁要求新增导出文件必须登记）。

### 排除
- 不安装 `react-dropzone` / `attr-accept` / `file-selector`：当前工作区 `node_modules`、`docs/node_modules` 与 pnpm store 均无这些包缓存，且本轮禁止网络工具；自行实现等价的 `accept` 匹配、拖拽计数与校验逻辑（参考 `/tmp/non-ui-dropzone-ref.RYh8v3/src/index.tsx`、`src/utils/index.ts`）。
- 不做 HTTP 上传、进度、分片、断点续传、图片预览或粘贴上传（`onPaste`）。
- 不改动主检出用户未提交文件：`src/components/ui/ToastProvider.tsx`、`docs/src/examples/ToastProviderExample.tsx`、`AGENTS.md`、`.nonllis/.gitignore`。
- 不 push、不 merge、不提交未授权代码，不改动其他项目，不启动/停止已有 Vite 服务。

### 规范与约束
- 按 `.nonllis/workflow.md`：已建任务 `.nonllis/tasks/12-25-file-upload`，PRD 获批后方可 `nonllis_task start`；批准覆盖范围内的本地提交，实际实施在独立 git worktree 中，保持主检出其他修改不变。
- 按用户约束本任务不派发任何 agent、不使用网络工具、不读取凭据；实施阶段以主会话逐行自检 + 全量验证（`pnpm typecheck`、`pnpm test`、`pnpm -C docs build`）替代独立 reviewer（需在批准时知悉这一流程偏离）。
- `.nonllis/spec/component-docs.md` 与 `src/test/theme.tsx` 是文档站与明暗不变式的依据。

## Decisions
- 依赖策略与 API 契约见 `design.md`；如需调整，请在批准前提出。

### 待确认取舍
Q1 核心实现策略：直接新增 `react-dropzone` 依赖，还是零新依赖自研等价逻辑？（为什么重要：决定消费方依赖树与本轮能否离线落地）
- A 零新依赖自研（推荐）：与「源码直出 + 语义 token 薄封装」一致，离线可实施、可测；代价是需自行维护 accept/拖拽状态机及对应测试
- B 新增 `react-dropzone` 依赖：复用成熟 hook 与 `file-selector`；代价是本轮离线无包缓存且禁止联网，无法安装验证，并给消费方增加 3 个依赖

Q2 公共 API 范围：只导出 `FileUpload` UI 组件，还是同时导出 headless hook？（为什么重要：决定公共面与后续维护成本）
- A 仅 `FileUpload` + 类型（推荐）：满足当前需求，公共面最小；代价是自定义 UI 的消费方需自行组合
- B 另导出 `useFileDropzone` hook：便于复用拖拽逻辑；代价是多一套 hooks 契约与测试面积

Q3 已选文件变更模型：受控 `value` 优先 + 非受控 `defaultValue`，是否同时保留 `onDrop(accepted, rejections)`？（为什么重要：与项目受控优先惯例及 react-dropzone 迁移成本相关）
- A `value`/`defaultValue`/`onChange` + `onDrop`（推荐）：既符合项目受控优先，又与参考库回调形态对齐；代价是 `onChange` 与 `onDrop` 的触发边界需在测试中明确锁死
- B 仅 `onDrop` 非受控内部状态：与 react-dropzone 更接近；代价是与本库受控优先惯例不一致，外部清空/回填列表不便

回答示例：`all A` / `Q1A Q2A Q3A`。批准单独确认，不编号。

## Plan（large：每片 ≤45 分钟，含验证命令）
1. 核心与 UI：实现 `src/components/ui/FileUpload.tsx`（accept 匹配、大小/数量/自定义校验、拖拽状态机、按钮+隐藏 input、已选列表与拒绝提示、受控/非受控）→ `pnpm typecheck`。
2. 行为测试：实现 `src/components/ui/FileUpload.test.tsx`（选择、键盘、拖拽、accept/maxSize/maxFiles/validator/getErrorMessage、禁用、受控/非受控、移除、暗色容器不变式、无障碍）→ `pnpm test`。
3. 导出与文档：`src/index.ts`、`docs/src/examples/FileUploadExample.tsx`、`docs/src/components.ts`、`README.md`、`llms.txt` → `pnpm typecheck && pnpm test && pnpm -C docs build`。
4. 独立 worktree 集成与逐行自检：在 worktree 中完成上述改动与本地提交准备（不自行 merge/push/提交到主检出），核对主检出 4 处用户修改未变 → `git status --short`、全量验证命令。

## Acceptance Criteria
- [ ] `pnpm typecheck` 通过；`pnpm test` 全量通过（含新增 `FileUpload.test.tsx` 与 `src/test/llms.test.ts` 索引双向锁）。
- [ ] `pnpm -C docs build` 通过，文档站新增 `#/components/file-upload` 可直达、可交互（含复制源码），窄屏无横向溢出。
- [ ] 点击与键盘（Tab/Enter/Space）均能打开文件选择；拖拽接受/拒绝态可视且禁用时不响应；同一文件可重复选择；非文件拖放不被阻止默认行为；启用时 reject 态仍允许 drop 并展示拒绝原因或按名额部分接受。
- [ ] `accept`（MIME / `image/*` / `.ext`）、`maxSize`、`maxFiles`、`multiple=false`、`validator` 均产生准确接受/拒绝结果，`role="alert"` 显示文件名与可读原因，`getErrorMessage`/`labels` 可覆盖。
- [ ] 受控 `value` 由调用方持有；非受控 `defaultValue` 可内部更新；移除单个文件只调用 `onChange`、不触发 `onDrop`；无 HTTP/fetch/XHR 与服务端依赖；README 说明以 `File[]` 构造 `FormData` 而非原生表单自动提交。
- [ ] 组件零颜色字面量、零 `dark:` 分支，`renderInTheme(..., 'dark')` 与亮色 DOM/类串一致；按钮有可访问名称、移除按钮带文件名、焦点环走 `--focus`。
- [ ] 主检出 `src/components/ui/ToastProvider.tsx`、`docs/src/examples/ToastProviderExample.tsx`、`AGENTS.md`、`.nonllis/.gitignore` 未改动、未暂存；未 push、未 merge、未启动/停止 Vite 服务。
- [ ] 无法在 jsdom/离线条件下验证的部分（真实系统文件对话框、真实 OS 拖拽、Chromium 320px 视觉与真机明暗渲染、跨浏览器行为）在交付报告中明确列出。
