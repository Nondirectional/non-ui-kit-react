# 补齐组件展示站的公开组件

Tier: large

## Goal

让现有 @non/ui 展示站覆盖组件库的全部公开 UI 组件，并交付可交互预览和可复制的用法。

## Requirements

- 以 `src/index.ts` 的公开 UI 导出为范围，在 `docs/src/components.ts` 的现有六页基础上补齐 35 页。每页沿用 `#/components/<slug>` 链接和现有预览、源码复制模式。
- 将组合 API 放在同一页演示。Card、Table、Tabs、RadioGroup 和 SegmentedControl 展示各自子组件；现有 DatePicker 页补充独立 CalendarPanel 的用法。Icons 用一页覆盖全部公开图标，Tooltip 页与全局确认、提示页演示各自 Provider 的用法。
- 每个页面提供符合实际用法的 TypeScript 示例。交互组件应展示可操作的状态变化，展示类组件应给出足够区分主要形态的样例。ThemeToggle 示例接入站点现用主题，Markdown 展示常见排版和代码高亮，ChatComposer 展示输入、提交、停止和附件区等典型用法。
- 保留现有六页的链接和交互。更新后的侧栏支持窄屏目录，示例适配明暗主题，代码复制以实际运行的 TSX 为来源。
- 发布范围为展示站及相关文档。验证后将通过审核的变更快进推送至远端 `master`，跟踪其 GitHub Actions 部署并验证现有 Pages 地址。

## 新增页面清单

| 分组 | 页面 |
| --- | --- |
| 基础 | IconButton、Icons、InlineCode |
| 表单 | Textarea、MultiSelect、RadioGroup、DateTimePicker、Switch、Checkbox、FormField、FilterBar、MoneyInput、QuantityInput |
| 反馈 | Tooltip、Dot、StatusDot、Banner、ConfirmProvider、ToastProvider、EmptyState |
| 数据展示 | Table、Badge、Pagination、JsonView、DiffView |
| 导航与布局 | Card、Tabs、PageHeader、NavItem、Disclosure、ThemeToggle、SegmentedControl、SplitPane |
| 内容与聊天 | Markdown、ChatComposer |

## Acceptance Criteria

- [x] 全部 41 个组件页可从目录进入，链接可直接打开和刷新。公开组合子组件、CalendarPanel、三个 Provider 和全部公开图标均有可用示例。
- [x] 新页面可复制的 TSX 与实际演示文件一致。每类代表性组件的触发、选值、开关、查找、确认、分页或调整等核心交互均可操作。
- [x] 浏览器检查全部页面渲染，验证明暗主题、窄屏导航、代表性示例的键盘操作和局部滚动。现有六页通过回归验证。
- [x] 组件库类型检查、测试及文档站生产构建通过。该提交的远端 Pages 部署成功，原 HTTPS 地址可访问新增页面。

## Plan

1. 补齐基础和表单示例（≤45 分钟）。运行 `pnpm -C docs typecheck`，核对受控输入与选择状态。
2. 补齐反馈和数据展示示例（≤45 分钟）。运行 `pnpm -C docs typecheck`，检查提示、确认反馈以及表格排序和分页。
3. 补齐导航布局与内容聊天示例（≤45 分钟）。运行 `pnpm -C docs typecheck`，检查分栏、主题、Markdown 和 ChatComposer。
4. 集成分组目录、CalendarPanel 并验证站点（≤45 分钟）。运行 `pnpm typecheck`、`pnpm test`、`pnpm -C docs build`，用浏览器核对 41 页和关键交互。
5. 完成独立评审和发布验收（≤45 分钟）。以提交 SHA 核对 GitHub Actions 部署结果，并在现有 Pages 地址复验新增页面。

## Decisions

- 将组合导出放在对应组件的示例页，图标作为一个图册展示。Provider 的页面同时展示对应 hook 的实际调用。

## 本地验证

- 41 个链接与 41 份示例逐一对应，覆盖 58 个具名公开 UI 导出及 37 个图标。
- 组件库类型检查和 407 项测试通过。文档站冻结安装、类型检查和生产构建通过。
- Chromium 验证全部页面的直达、刷新、复制及 320px 导航，复测现有六页和新增的关键交互。独立消费项目验证主分支安装和五个 Provider 相关示例的独立运行。
- 独立评审和复审通过。修复后验证金额及数量精确回显、弹窗和空状态的键盘焦点，以及 320px 展开日历。

## 线上验收

- 功能提交 `66e683c` 已推送至远端 `master`，[GitHub Actions 部署](https://github.com/Nondirectional/non-ui-kit-react/actions/runs/51094692446) 成功。
- 线上入口及 JS、CSS 与该版构建一致。Chromium 加载了 41 页及其源码，并通过图标、核心交互和 Markdown 直达、刷新及剪贴板检查。
