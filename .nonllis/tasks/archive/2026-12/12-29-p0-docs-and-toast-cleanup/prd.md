# P0 文档清单补登与 Toast 堆叠交互收口

## Goal
补齐 README / `llms.txt` / 入口注释中的组件与图标清单欠账，并把工作区悬置已久的 `ToastProvider` 堆叠交互与示例改动收口为可回归、已验证、写入 `CHANGELOG` 的稳定状态。

## Requirements

- **Toast 未提交改动收口（已确认 Q1A：保留并收口）**：
  - 现状：主人既有未提交修改位于 `src/components/ui/ToastProvider.tsx`（`ToastStack` / `ToastCard`）与 `docs/src/examples/ToastProviderExample.tsx`（`previewStack` 逐条延迟弹出并清理定时器），当前 29 个相关测试（含 `llms.test.ts`）在改动下已通过，但缺少覆盖新结构不变量的回归断言，也未写入 `CHANGELOG.md`。
  - 核对并保留的结构与交互语义：
    - 「展开/收起 N 条消息」按钮按位置放到折叠露边所在的外侧：底部堆叠（`bottom === true`，`flex-col-reverse`）放在 DOM 最前、顶部堆叠放在 DOM 最后（`ToastProvider.tsx:184,214`），使按钮出现在屏幕外侧边缘而不压住最新主卡片；方向箭头随 `expanded` 与 `bottom` 翻转（`ToastProvider.tsx:162`）。
    - 折叠态去掉旧的额外 `h-2` 占位条，改用轨道 `grid-rows-[0fr]` + `min-h-2` + 内层固定高卡片只露背景边缘，非顶层卡片隐藏子内容并禁用指针事件（`pointer-events-none`），保持「折叠后只有首条可操作」（`ToastProvider.tsx:305-334`）。
    - 保留 `starting:` 入场位移/透明度过渡与关闭位移动画调整；全部过渡带 `motion-safe:` 前缀，只用语义 token，无 `dark:` 分支与颜色字面量。
    - 示例 `previewStack` 的定时器在重复点击与卸载时清理（`ToastProviderExample.tsx:57-72`），不泄漏。
  - 回归测试补充（`src/components/ui/ToastProvider.test.tsx`）：不耦合像素动画，断言可验证的 DOM/交互契约——① 六种 `position`（覆盖 `top-center` 与 `bottom-center` 两种 `bottom` 取值即可代表两类方向）下展开按钮与消息列表的相对 DOM 顺序符合「外侧」规则，`aria-expanded` 切换正确；② 多条消息折叠时非首条卡片禁用指针交互、手动展开后全部恢复可操作并暂停计时（沿用现有 fake timers 写法）。
  - 若实施或浏览器实测发现上述改动存在布局/交互缺陷（如 320px 溢出、展开按钮遮挡或误触、折叠露边错位），在保持公开 API 不变的前提下最小修复并补测。
- **README 组件清单补登**（`README.md:278-323`）：
  - 为以下 12 个已根入口导出但表格缺失的组件补行（单行或按现有风格合并同族项，措辞简洁、与 `llms.txt` 及源码契约一致，不夸大未实现能力）：`DataTable`（可注明子能力入口/文件或核心模式，含 `mode="client"` 与默认受控）、`Pagination`、`EmptyState`、`Checkbox`、`RadioGroup` / `RadioGroupItem`、`Banner`、`StatusDot`、`FormField`、`PageHeader`、`FilterBar`、`MoneyInput`、`QuantityInput`。
  - 同步核对 `README.md:312` 的 `ToastProvider` 行与下方「Toast 消息」段（`README.md:362`）：把「悬停、聚焦或使用数量按钮展开」的描述补准确（展开按钮位于堆叠外侧边缘），不改其他段落。
- **`llms.txt` 与入口注释图标清单同步**：
  - `llms.txt:99-100` 的「35 个」改为「37 个」，在图标名单正确位置补上 `IconArrowUp`、`IconStop`（保持顿号分隔格式与现有条目一致），并核对 `ToastProvider` 条目（`llms.txt:95`）的展开交互描述准确。
  - `src/index.ts:173` 注释「35 个线性描边图标」改为「37 个线性描边图标」，不动导出语句。
- **`CHANGELOG.md` 补登**：在 `## Unreleased`（`CHANGELOG.md:6`）记录 Toast 堆叠视觉/展开按钮位置与折叠露边优化（非破坏性、公开 API 不变），以及 README / `llms.txt` 清单补全。版本号保持 `0.11.0` 不变（`package.json` 不改），不打 tag、不 push。
- **遵守的规范与边界**：
  - 遵守 `.nonllis/spec/component-docs.md`（示例默认导出、自包含、`pnpm -C docs build`、浏览器直达/交互/窄屏/明暗核对）与 `README.md` 的语义 token、无 tailwind-merge、`cn` 只追加布局类约束。
  - 不改 `ToastProvider` 的公开 props / `ToastApi` / `ToastOptions` 类型签名，不新增运行时依赖，不引入 `labels` 新接口（保持范围最小）。
  - **排除项（Non-goals）**：
    - 不触碰未跟踪的 `.nonllis/.gitignore`、`.openidea/`、`AGENTS.md`，提交时只做 selective commit。
    - 不处理其他 worktree 遗留的 `12-25-file-upload` 任务指针异常，不 push、不打 tag、不发 GitHub Release。
    - DataTable 的 Safari / Firefox 跨浏览器补测不纳入本任务验收（本机 Linux 无 Safari），仍在 journal 保留为已知未验证项。
    - 不做 `InlineCitation`、主题配色编辑器下沉（属后续独立任务）。

## Planned Paths
- `README.md`
- `llms.txt`
- `CHANGELOG.md`
- `src/index.ts`
- `src/components/ui/ToastProvider.tsx`
- `src/components/ui/ToastProvider.test.tsx`
- `docs/src/examples/ToastProviderExample.tsx`

## Acceptance Criteria
- [ ] `README.md` 组件清单表格中出现全部 12 个此前漏登的导出名（用 `grep` 逐项核对计数 > 0），说明与实际 API 一致；`ToastProvider` 展开说明准确。
- [ ] `llms.txt` 图标数写为 37 且 37 个 `Icon*` 名称与 `src/icons.tsx` 导出逐一对应（脚本核对集合相等）；`src/index.ts` 注释同步为 37。
- [ ] `src/components/ui/ToastProvider.test.tsx` 新增覆盖「展开按钮在列表外侧的 DOM 顺序 + `aria-expanded` 切换」「折叠态非首条不可交互 / 展开后恢复并暂停计时」的测试用例，全部通过。
- [ ] `CHANGELOG.md` 的 `## Unreleased` 记录 Toast 视觉/交互收口与文档清单补全；`package.json` version 未变；公开类型签名 diff 无变化。
- [ ] 在最后一次文件修改后依次以退出码 0 通过：`pnpm typecheck`、`pnpm test`、`pnpm -C docs build`。
- [ ] 浏览器实测文档站 `#/components/toast-provider`：直达加载正常；「预览多条堆叠」按节奏逐条弹出；点击展开/收起按钮在顶部（`top-center` 等）与底部（`bottom-right` 等）位置均位于外侧露边处且不遮挡最新主卡片，悬停/聚焦暂停计时；浅色与深色主题可读、边框/阴影层次正常；320px 视口无横向溢出。记录实测结果；DataTable Safari/Firefox 未验证项如实注明。
- [ ] 仅对本任务 Planned Paths（加 nonllis 自身任务记录文件）做 selective 本地提交，不 push、不打 tag；提交前向用户确认或依用户 PRD 批准中的提交授权执行，未跟踪的既有文件保持未跟踪且未暂存。

## Decisions
- Toast 未提交改动已确认采用 **保留并收口（Q1A）**：其几何方向与 `flex-col-reverse` / `flex-col` 匹配，解决折叠态占位高度跳变与按钮遮挡问题，现有测试已全部通过；围绕该方案补回归测试、文档与浏览器验收，不回退至 HEAD。
- 不发版、不改版本号：Toast 调整属非破坏性体验改进，先记入 `## Unreleased`，后续与 `InlineCitation` 或其他功能一起发版（发版另需授权）。
