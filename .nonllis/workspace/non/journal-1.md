# Journal - non (Part 1)

> AI development session journal
> Started: 2026-12-22

---



## Session 1: 搭建组件展示站与六个组件页
<!-- nonllis:session 1 -->

**Date**: 2026-12-22
**Task**: 12-22-component-docs
**Branch**: `master`

### Summary

交付 Vite + React 组件文档站、快速开始和六个可交互、可复制源码的组件页。

### Decisions

- 文档站通过 pnpm 本地链接读取当前 checkout，示例预览和可复制 TSX 共用源码。
- 采用哈希路由和相对资源路径，使静态子路径部署支持直达和刷新。
- 独立评审首轮发现快速开始、复制反馈、弹窗焦点、窄屏导航焦点和输入换行五项问题。修复并验证后复审通过。实际读屏播报未实测。
- dispatch: worker=2 同一线程（约 5 分钟合计），reviewer=2 同一独立线程（约 4 分钟合计）

### Git Commits

| Hash | Message |
|------|---------|
| `ffd349a` | feat(docs): add interactive component showcase |

### Testing

- [OK] pnpm typecheck 与 pnpm test 通过（393 项）。文档站类型检查与生产构建通过。
- [OK] 在独立目录用两份冻结 lockfile 安装并构建通过。
- [OK] Chromium 在开发站和静态子路径覆盖六页导航、直达刷新、源码复制、主题保留、窄屏及组件交互。
- [OK] 独立 Vite 项目按快速开始接入发布版，浏览器确认 Button 样式，生产构建通过。
- [OK] Chromium 复测弹窗焦点、重复复制反馈、窄屏重选当前页与长文本换行通过。

### Status

[OK] **Completed**


## Session 2: 配置 GitHub Actions 自动部署组件展示站
<!-- nonllis:session 2 -->

**Date**: 2026-12-22
**Task**: 12-22-pages-auto-deploy
**Branch**: `master`

### Summary

远端 master 推送自动构建和部署组件展示站，首轮 Pages 上线和六页浏览器验收通过。

### Decisions

- 远端发布以 e3e547c 为基线，快进推送 f0d3ef4。源代码与工作流随远端发布提交集成。
- GitHub Pages 使用 workflow 发布源，github-pages 环境允许 master 和 gh-pages。
- 并发组使用 queue: max。独立初审发现默认队列会替换待运行推送，修正后复审通过。
- dispatch: worker=2(~4m) reviewer=2(~3m)，分别复用同一实现和同一独立评审线程。

### Git Commits

| Hash | Message |
|------|---------|
| `62f6ec5` | ci(pages): automate component docs deployment |

### Testing

- [OK] 两份冻结 lockfile、文档生产构建、库类型检查和 391 项测试通过。
- [OK] 仅忽略 v1.7.12 对 GitHub 已支持的 queue 键的 schema 诊断，actionlint 其余检查及结构断言通过。
- [OK] GitHub Actions 51085330187 由 f0d3ef4 的 push 触发并完成构建和部署。
- [OK] 线上 HTML、JS、CSS 字节与本地同提交构建一致，Chromium 通过六页直达刷新、复制、交互、主题和窄屏验证。

### Status

[OK] **Completed**


## Session 3: 合并远端 master 到本地并处理版本冲突
<!-- nonllis:session 3 -->

**Date**: 2026-12-22
**Task**: 12-22-sync-local-master
**Branch**: `master`

### Summary

本地合并远端 master 并保留双方组件修改和已有展示站。

### Decisions

- 采用远端发布版本 0.10.0，保留两条 ChatComposer 发布记录，本地 SegmentedControl 条目完整移入 Unreleased。
- 独立评审通过。合并提交的父提交为原本地 25c0786 和远端 f0d3ef4。
- dispatch: worker=0 reviewer=1(~1m)

### Git Commits

| Hash | Message |
|------|---------|
| `c7f5a8d` | Merge origin/master into local master |

### Testing

- [OK] 两份 lockfile 冻结安装通过。
- [OK] pnpm typecheck、pnpm test（407 项）与 pnpm -C docs build 通过。
- [OK] Git 检查确认双方父提交都可从本地 master 到达，领先 6、落后 0（合并提交时点），两个原有未跟踪文件内容与合并前一致。

### Status

[OK] **Completed**


## Session 4: 补齐组件展示站的公开组件
<!-- nonllis:session 4 -->

**Date**: 2026-12-22
**Task**: 12-22-complete-component-docs
**Branch**: `master`

### Summary

新增 35 个示例页并补充 CalendarPanel，41 页展示站已在 GitHub Pages 验证上线。

### Decisions

- 41 个页面覆盖 58 个具名公开 UI 导出及 37 个图标。组合 API 随所属页面演示，预览和可复制源码按需加载同一文件。
- 快速开始通过 master 安装涵盖最新版示例的源码，Markdown 单独加载高亮主题。
- 独立评审和复审通过，精确回显金额及数量，恢复确认和空状态示例的键盘焦点。
- dispatch: worker=9（5 个线程，首轮并行约 4 分钟，另有补修） reviewer=3（2 个独立线程，首轮并行约 2 分钟，随后一次复审）

### Git Commits

| Hash | Message |
|------|---------|
| `66e683c` | feat(docs): showcase all public components |

### Testing

- [OK] 根库类型检查和 407 项测试通过。文档依赖冻结安装、类型检查、生产构建通过。
- [OK] 本地 41 页直达、刷新、源码复制及 320px 导航通过。核心交互、键盘、主题、独立 Provider 复制验证通过。
- [OK] 线上 Actions 51094692446 部署成功，入口和静态资源与构建一致，Chromium 核对 41 页及实际交互。

### Status

[OK] **Completed**


## Session 5: 主题配色换肤与浅深色独立记忆
<!-- nonllis:session 5 -->

**Date**: 2026-12-23
**Task**: 12-23-theme-color-palettes
**Branch**: `master`

### Summary

组件库和展示站新增四套明暗配色，分别记忆浅色与深色的选择，已完成本地验证和提交。

### Decisions

- 使用根元素的两个配色属性与已有 .dark 类。默认紫和成功、警告、错误等语义状态继续使用原有令牌。
- 独立复审通过。修复同步首屏脚本、非法明暗回退、跨标签页顺序合并、Select 高亮对比度及配色选中语义；README 和快速开始的生产消费端已复验。
- dispatch: worker=6（3 个实现线程，首轮并行约 5 分钟，补修约 4 分钟） reviewer=3（首轮 2 个独立线程并行约 3 分钟，复审约 3 分钟）

### Git Commits

| Hash | Message |
|------|---------|
| `b6a1cec24a1d18ac369447a6660f2a5acba0bde1` | feat(theme): add independent light and dark palettes |

### Testing

- [OK] 根库类型检查、50 个文件的 432 项单测、展示站类型检查和生产构建通过。
- [OK] Chromium 验证八种配色与明暗组合、Dialog 与两类 Select、焦点和文字对比度、手动与系统切换、刷新和存储异常。两标签页顺序修改两种明暗的配色后均保留。
- [OK] 生产展示站以及分别采用 README、快速开始片段的独立 Vite 消费端，在延迟应用脚本时验证首屏类名、配色属性和背景计算样式。
- [OK] 41 个组件页的桌面导航、刷新、源码和复制回归通过。41 页 320px 窄屏无横向溢出，配色入口的键盘选择、选中态和焦点回归通过。

### Status

[OK] **Completed**


## Session 6: 自定义配色与浅深色独立编辑
<!-- nonllis:session 6 -->

**Date**: 2026-12-23
**Task**: 12-23-custom-theme-palettes
**Branch**: `master`

### Summary

组件库与展示站支持独立编辑并保存浅色和深色的主色、页面背景和卡片背景，已验证并提交到本地 master。

### Decisions

- 用同一个解析器生成局部预览、页面令牌和首屏配色。预设 ID 沿用旧格式，扩展逐组自定义颜色与启用状态。
- 保存当前组时保留另一组草稿。内置预设和自定义共享持久化状态，拒绝写入时继续在当前页应用并提示。
- 独立评审及复审通过。修复了衍生悬停色对 Markdown 链接的对比度、编辑器错误和焦点的对比度、保存反馈、拒绝写入时的预设提示，以及状态提示底色。
- dispatch: worker=7（4 个实现分工，3 次补修，均并行） reviewer=4（2 个首轮独立评审、1 个整体验收复审、1 个提示对比度专项复审）

### Git Commits

| Hash | Message |
|------|---------|
| `8d104c7e6037d3115fd9efea4986e966ba254103` | feat(theme): add custom light and dark palettes |

### Testing

- [OK] 组件库和文档站类型检查、51 个文件的 467 项单测与生产构建通过。
- [OK] 验证独立草稿、逐组保存及恢复默认、取消、格式与对比度反馈、系统外观、预设切换保留自定义、刷新首屏、坏值和存储失败回退，以及跨页签顺序写入。
- [OK] 生产浏览器覆盖 320px 键盘操作和返焦、Dialog 与 Select 弹层、Markdown 引用链接、八种预设组合、41 个组件页。极限配色下的校验、成功与拒绝写入提示实测均为 4.542:1。
- [OK] 用 README 和快速开始的可复制接入配置构建两个独立 Vite 样例，验证应用 JS 延迟时恢复自定义配色、保存以及刷新。

### Status

[OK] **Completed**


## Session 7: 优化 Toast 堆叠、交互与异步反馈
<!-- nonllis:session 7 -->

- **Date**: 2026-12-25 · **Task**: 12-25-toast-interactions · **Branch**: `master`
- 摘要　升级 Toast 消息堆叠、暂停计时、操作按钮和 Promise 原位反馈，更新文档和示例。
- 提交　`2201ea331f084ad748ffbef2041cf01d398a056b` feat(toast): 支持可展开消息堆叠、操作与异步反馈
- 验证　git diff --check 通过
- 验证　pnpm typecheck 通过
- 验证　pnpm test 51 文件 474 项通过
- 验证　pnpm -C docs build 通过
- 验证　node /tmp/nt.cjs 和 node /tmp/nt-extra.cjs Chromium 明暗、键盘、320px 触屏、动画偏好、复制、计时及滚动边界通过
- 复核　independent review (/root/toast_recheck): 独立复审通过，已核对 Toast 堆叠与计时、异步、可访问性、公开类型兼容、测试和文档。
- 记录　保留单参数重载，修复首次评审发现的 forEach 类型回归并全量复验。补验滚动边界通过。
- 记录　dispatch: worker=0 reviewer=2（约 2 分钟）


## Session 8: P0 · 接入 v9 与受控兼容
<!-- nonllis:session 8 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p0-core · **Branch**: `master`
- 摘要　DataTable 接入 TanStack Table 9.3.8，保留受控排序和分页，基础 Table 不引入引擎。
- 提交　`f70129230bd3262189d2ef0eda489a844e6ea0e9` feat(data-table): 接入 TanStack Table v9 并保留受控排序与分页
- 验证　pnpm typecheck 通过
- 验证　pnpm test 53 文件 552 项通过
- 验证　pnpm --dir docs build 通过
- 验证　Chromium 360px 当前页、横滚、翻页、排序通过
- 验证　Vite 独立入口体积检查通过，DataTable gzip 增加 14797 字节
- 复核　independent review (/root/review_final): 独立复审通过，核对受控兼容、同引用列追加修复、回归测试、依赖和体积证据。
- 记录　两次独立只读评审。首评提示列缓存风险，新增测试复现，移除列缓存后全量复验并通过新线程复审。
- 待办　P0-2 待批准后实施本地排序与分页


## Session 9: 增强 DatePicker：键盘/ARIA 与范围/多选能力
<!-- nonllis:session 9 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datepicker-p0-p1 · **Branch**: `master`
- 摘要　DatePicker/CalendarPanel 补齐 P0（grid ARIA、roving tabindex 键盘导航、data 属性、today/受控月份/边界/下拉跳转/autoFocus）与 P1（single/range/multiple 判别联合、DateMatcher、renderDay/footer/showOutsideDays/weekStartsOn），并同步纯函数导出、文档与规范。

| Hash | Message |
|------|---------|
| `29f14663c7ea06bdb5969378f3a4a842b5a524c4` | fix(date-picker): 移除 index.ts 中误带的无关导出 |
| `24ec6c95358c348c1010dea2bcbcfd99912fb790` | feat(date-picker): 增强键盘/ARIA 与范围/多选能力 |

- 验证　pnpm test：53 files / 568 tests passed（含本任务 130 个日期相关用例）
- 验证　pnpm typecheck：通过
- 验证　pnpm -C docs build：通过
- 复核　independent review (acp_delegate reviewer del_2kbi7z_kj6b（最终复审通过）+ del_2khqpr_ul7c（追加提交 29f1466 单行还原复审通过）): P0（grid ARIA、roving tabindex 键盘导航、data 属性、today/受控月份/边界/下拉跳转/autoFocus）与 P1（single/range/multiple 判别联合、DateMatcher disabledDates/hiddenDates/modifiers、renderDay/footer/showOutsideDays/weekStartsOn）全部实现并通过独立只读评审；前两轮提出的 P2/P3 均已修复复验。追加提交 29f1466 仅还原误带的无关 ToastPosition 导出行，评审确认本任务导出完整且 HEAD 自洽。


## Session 10: 为 Toast 增加位置配置和滑动关闭
<!-- nonllis:session 10 -->

- **Date**: 2026-12-25 · **Task**: 12-25-toast-position-swipe · **Branch**: `master`
- 摘要　Toast 支持六种位置及可关闭的双向横滑手势，文档站新增位置预览和滑动开关。
- 提交　`c123398da4ac2b22f3e053c037dd2592fa6dbb6b` feat(toast): 支持六种消息位置与双向滑动关闭
- 验证　git diff --cached --check 通过
- 验证　pnpm typecheck 通过
- 验证　pnpm test 53 文件 570 项通过
- 验证　pnpm -C docs build 通过
- 验证　node /tmp/pos-old.cjs 和 node /tmp/pos-browser.cjs Chromium 桌面与 320px 触屏六位置、横滑、禁用、底部滚动和原有交互通过
- 复核　independent review (/root/position_review): 独立评审通过，已核对 Toast 六位置、双向滑动、计时、导出、测试及文档。
- 记录　使用同一堆叠切换位置，保留纵向滚动。调整测试主指针及固定时间戳后全量复验通过。
- 记录　dispatch: worker=0 reviewer=1（约 1 分钟）


## Session 11: P0 · 本地排序、分页和类型增强
<!-- nonllis:session 11 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p0-client · **Branch**: `master`
- 摘要　DataTable 新增本地排序、计算列与自动分页，保留默认受控模式和可继承的旧接口。
- 提交　`08f77cd8632acf8527fd71a40e143bb9698fd7bf` feat(data-table): 支持本地排序、计算列与自动分页
- 验证　pnpm typecheck 通过
- 验证　pnpm test 53 文件 570 项通过
- 验证　pnpm --dir docs build 通过
- 验证　360px Chromium 两模式排序、分页、每页条数及横滚通过
- 验证　git diff --cached --check 通过
- 复核　independent review (/root/client_final): 最终独立评审通过，核对类型继承修复、模式互斥、本地排序分页、受控兼容、文档和规范。
- 记录　三次独立评审。首评发现接口继承回归，恢复 DataTableProps 接口并单独导出 DataTableClientProps，补编译测试并全量复验通过。新增契约规范后重复全量验证与最终独立复审。
- 待办　P1-1 行选择、工具栏和批量操作待批准。


## Session 12: P1 · 行选择、工具栏与批量操作
<!-- nonllis:session 12 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p1-selection · **Branch**: `master`
- 摘要　DataTable 支持受控与非受控跨页选择、本页全选和半选、禁选行、工具栏及批量操作。
- 提交　`81f84e7dafe33a79ffc1218a6b4a1a5ca8fbd8aa` feat(data-table): 支持跨页行选择、工具栏和批量操作
- 验证　pnpm typecheck 通过
- 验证　pnpm test 53 文件 574 项通过
- 验证　pnpm --dir docs build 通过
- 验证　360px Chromium Tab/空格、半选、禁选、跨页、排序、批量操作和清空通过
- 验证　git diff --cached --check 通过
- 复核　independent review (/root/selection_final): 独立复审通过，已核对原始 ID、本页可选范围、受控更新、批量操作、可访问性、测试和文档规范。
- 记录　本页切换只影响可选行，工具栏清空作用于全部页。两轮独立只读评审通过，补规范后重新全量验证。
- 待办　P1-2 搜索、筛选和列显隐等待批准。


## Session 13: P1 · 全局搜索、列筛选与列显隐
<!-- nonllis:session 13 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p1-filter · **Branch**: `master`
- 摘要　DataTable 接入全局搜索、列文本筛选和列显隐，支持远程条件回调，保留跨页选择。
- 提交　`7f03f5abc624098ee2959eec1844a15fb4faa22e` feat(data-table): 支持全局搜索、列筛选与列显隐
- 验证　pnpm typecheck 通过
- 验证　pnpm test 53 文件 581 项通过
- 验证　pnpm --dir docs build 通过
- 验证　360px Chromium 过滤排序、显隐菜单键盘和焦点、清空、远程查询及跨页选择通过
- 验证　git diff --cached --check 通过
- 复核　independent review (/root/filter_accept): 最终独立只读复审通过，核对过滤顺序、总数和加载页码、手动模式回调、列显隐、类型导出、测试和规范。
- 记录　四轮独立评审。修复加载后筛选页丢失并补清空前远程行序、总数和回调断言，复验和复审通过。
- 待办　P1-3 固定表头、固定列、密度和展开行待批准。


## Session 14: P1 · 固定表头、固定列、密度与展开行
<!-- nonllis:session 14 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p1-layout · **Branch**: `master`
- 摘要　DataTable 支持固定表头、实测宽度的左右固定列、三档密度和按行 ID 展开详情，保留基础 Table 契约。
- 提交　`5cc1c1107c5fbc8cb5e100fa90fcc5f5db18d3da` feat(data-table): 支持固定表头和列、密度切换与行详情
- 验证　pnpm typecheck 通过
- 验证　pnpm test 53 文件 585 项通过
- 验证　pnpm --dir docs build 通过
- 验证　Chromium 320、360、760、1080、1440px 滚动与偏移验证通过，明暗、列隐藏、密度、展开和 Tab 焦点验证通过，筛选和跨页选择回归通过
- 验证　git diff --cached --check 通过
- 复核　independent review (/root/layout_final): 最终独立只读复审通过，核对双向滚动、固定偏移与窄屏退让、密度、详情行 ID、键盘行为、测试及文档规范。
- 记录　窄屏预留 96px 中间滚动空间。修复 Tab 聚焦时固定列遮挡问题。两次独立只读评审通过，补规范后全量复验。
- 待办　P2-1 列宽、列顺序与偏好持久化待批准。


## Session 15: P2 · 列宽、列顺序与偏好持久化
<!-- nonllis:session 15 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p2-columns · **Branch**: `master`
- 摘要　DataTable 支持列宽调整、同组重排及可选的按表偏好保存和重置，联动显隐与固定偏移。
- 提交　`5ab3f5e06971e8a8f1f0db2273c1eca35755097f` feat(data-table): support column sizing, ordering and saved preferences
- 验证　pnpm typecheck 通过
- 验证　pnpm test 590 项通过
- 验证　pnpm --dir docs build 通过
- 验证　git diff --check 通过
- 验证　Chromium 320–1440px 布局、键盘调宽重排、刷新恢复与重置、复制通过
- 复核　independent review (/root/columns_final): 独立只读复审通过，确认列设置、固定布局、存储回退、测试与规范一致。
- 记录　重排限同一固定组内，开启 columnSettings 且指定 columnStorageKey 才持久化。
- 待办　P2-2 待批准，Safari 和 Firefox 未验证。


## Session 16: P2 · 多列排序、多级表头、树形与聚合
<!-- nonllis:session 16 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p2-model · **Branch**: `master`
- 摘要　DataTable 新增多列排序、多级表头、树形子行与过滤后分组汇总，保留单排序和基础 Table 契约。
- 提交　`239cd966152078f4c3e2893ad4a4d1a918bf9b6a` feat(data-table): add multi-sort, grouped headers, tree rows and group summaries
- 验证　pnpm typecheck 通过
- 验证　pnpm test 598 项通过
- 验证　pnpm --dir docs build 通过
- 验证　git diff --check 通过
- 验证　Chromium 320–1440px 多级表头对齐、显隐、重排、分组排序、汇总、树形详情及复制通过
- 复核　independent review (/root/model_final): 最终独立只读复审通过，确认多排序、跨度、树形身份、过滤后汇总、分页与新增契约一致。
- 记录　树形按顶层行分页，客户端分组按顶层组分页，聚合基于筛选后原始叶行。
- 待办　P2-3 待批准，Safari 与 Firefox 未验证。


## Session 17: P2 · 虚拟滚动与单元格编辑
<!-- nonllis:session 17 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-p2-scale · **Branch**: `master`
- 摘要　DataTable 接入 TanStack Virtual 动态测高，支持单元格草稿、校验、异步重试与焦点恢复，补齐一万行示例和性能基线。
- 提交　`9c2f7b4654fb615d1dcf0d58555ce91bf4ca2d2b` feat(data-table): virtualize dynamic rows and support editable cells
- 验证　pnpm typecheck 通过
- 验证　pnpm test 606 项通过
- 验证　pnpm --dir docs build 通过
- 验证　git diff --check 通过
- 验证　Chromium 320–1440px 滚至末行、测高、离屏恢复、错误重试、焦点及旧功能回归通过
- 验证　一万行 360px 视口挂载 10000→13，首次布局三次中位数 1242→21ms，体积测量通过
- 复核　independent review (/root/scale_accept): 最终独立只读复审通过，确认虚拟窗口、动态测量、编辑、焦点、兼容、测试与规范一致。
- 记录　虚拟化与编辑独立开启，按逻辑行测量 tbody，草稿按行列 ID 保存。同步入口 gzip 增加 16568 字节。
- 待办　8 个子任务均已完成，父任务待收尾。Safari 与 Firefox 未验证。


## Session 18: DataTable 接入 TanStack Table 并分阶段增强
<!-- nonllis:session 18 -->

- **Date**: 2026-12-25 · **Task**: 12-25-datatable-tanstack · **Branch**: `master`
- 摘要　完成 DataTable 接入 TanStack Table 父任务集成验收，核对 P0–P2 八批提交、归档、兼容性、组合交互和体积性能。
- 提交　`6aa709eb1696396c72e5ace14937b399938f2d56` docs(data-table): record integrated acceptance across all eight stages
- 验证　隔离导出 79c54f5 根与 docs 离线冻结安装通过
- 验证　pnpm typecheck 通过
- 验证　pnpm test 53 文件 606 项通过
- 验证　pnpm --dir docs build 通过
- 验证　Chromium 320–1440px 受控与本地、选择过滤、明暗布局、列设置与分组、虚拟编辑组合回归通过
- 验证　消费端体积与一万行首次布局复测通过，360px 挂载 10000→13，中位数 1385→19ms
- 验证　8 批归档状态、提交祖先、独立评审及 42 个目标链接核对通过
- 验证　git diff --cached --check 通过
- 复核　independent review (/root/parent_accept): 独立只读评审通过，确认 P0 兼容体积、P1 组合、P2 行模型及虚拟编辑、八批验收与归档路径一致，无阻塞项。
- 记录　父任务仅归档验收材料，无新组件契约。DataTable 独立入口全程 gzip 增加 54198 字节，基础 Table 增加 39 字节且无 TanStack 模块。
- 待办　Firefox 和 Safari 未验证。


## Session 19: FileUpload 上传组件（参考 react-dropzone）
<!-- nonllis:session 19 -->

- **Date**: 2026-12-25 · **Task**: 12-25-file-upload · **Branch**: `master`
- 摘要　新增零依赖 FileUpload 上传组件（选择/拖拽、校验拒绝、受控/非受控与文档测试规范），独立评审 PASS 后合入 master。
- 提交　`1a0b60378262edf79405d94affae8b2ca1f12bb1` feat(upload): add accessible FileUpload component
- 验证　pnpm typecheck 通过
- 验证　pnpm test 通过：54 文件 / 638 项（FileUpload 32 项，含 src/test/llms.test.ts 双向索引锁）
- 验证　pnpm -C docs build 通过，生成 FileUploadExample 产物
- 验证　Chromium headless（隔离端口 4189 + 临时 profile，CDP）验证通过：320px scrollWidth 305<=320、超长拒绝名 overflowWrap anywhere 无溢出、深色 --bg #0a0b0d、键盘 Enter 触发 input.click=1、DOM.setFileInputFiles 1 接受 2 拒绝且 input.value 重置、Input.dispatchDragEvent 文件 dropEffect=copy 且 drop 展示拒绝原因、纯文本 dragover 未阻止、运行时异常 0
- 验证　git diff --check 通过；两份 frozen lockfile 未变；主检出 4 处用户改动未触碰
- 复核　independent review (独立只读 reviewer runId del_32ggqf_67eg / session 01a2ad88-8721-725d-bfb9-cf3b18c582c4（最终状态 PASS；首轮 del_32bxu8_mqec / session 01a2ad85-4e7c-7497-a3aa-fe24f126bcee PASS）): 最终独立只读评审 del_32ggqf_67eg（session 01a2ad88-8721-725d-bfb9-cf3b18c582c4）对完整范围验收 PASS：产品 7 文件（FileUpload.tsx、FileUpload.test.tsx、src/index.ts、docs/src/examples/FileUploadExample.tsx、docs/src/components.ts、README.md、llms.txt）以及 .nonllis/spec/file-upload.md、spec/index.md、PRD/design 任务元数据与实现一致；无严重或一般问题，4 项建议级 NIT 不影响通过。逐项核验状态契约、仅文件拖放拦截与 reject 态 dropEffect=copy、accept/复合后缀/大小数量/自定义校验、a11y 与语义 token/明暗、320px 换行、文档与 llms.test.ts 双向索引锁，全部通过；主检出不变量保持。首轮独立只读评审 del_32bxu8_mqec 亦为 PASS。
- 记录　Q1A 零新增依赖自研、Q2A 仅公开 FileUpload 与类型、Q3A 受控 value/defaultValue/onChange + onDrop(accepted, rejections)
- 记录　两轮独立只读评审：首轮 del_32bxu8_mqec / session 01a2ad85-4e7c-7497-a3aa-fe24f126bcee PASS，终轮最终状态 del_32ggqf_67eg / session 01a2ad88-8721-725d-bfb9-cf3b18c582c4 PASS；均 0 blocker/major/minor、4 项 NIT 非阻断
- 记录　边界修正：仅文件拖放 preventDefault 并加强 hasDragFiles 与多实例卸载；reject 态 dropEffect 保持 copy 以支持 drop 后校验与部分接受；accept 扩展名 endsWith 兼容 .tar.gz；移除 public name 并说明以 File[] 构造 FormData；320px 长文本 wrap-anywhere；PRD/design 同步 multiple=false 首个合法文件替换
- 记录　按 nonllis-check spec 沉淀 .nonllis/spec/file-upload.md 并登记 .nonllis/spec/index.md，同步任务 PRD/design
- 记录　未验证边界：真实系统文件对话框、系统 OS 拖拽与 Firefox/Safari；CDP 为浏览器内合成拖放


## Session 20: AI Agent 组件迭代 Step 0：规范基线
<!-- nonllis:session 20 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step0-spec-baseline · **Branch**: `master`
- 摘要　建立 .nonllis/spec/agent-ui.md 并登记到 spec/index.md，固化 S1–S8 兼容策略、工程不变量、流式 parts 契约锚点与验收清单；未改产品代码。
- 提交　`6b411dd55ae7ad2a31a9b9938b3793a54f352746` docs(spec): AI Agent 组件迭代 Step 0 规范基线
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm test 通过（54 个测试文件 / 638 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　独立只读评审通过（acp_delegate reviewer del_6z0ik3_qa2g，无缺陷）
- 复核　independent review (acp_delegate reviewer del_6z0ik3_qa2g (/tmp/acp-delegate/del_6z0ik3_qa2g.out)): 独立只读评审（runId del_6z0ik3_qa2g）逐条核对 agent-ui.md 的 applies-to 与 7 组条款、全部代码锚点行号、S2 前现状与 S2 目标契约分节、spec/index.md 两处链接、工作区边界及 research/baseline.md 证据，结论为通过且无缺陷；实现者另于评审前重跑 pnpm typecheck、pnpm test（54 files / 638 tests）、pnpm -C docs build 均 exit 0。
- 记录　zhiyu、nontica 已归档，组件与状态机设计不为它们保留兼容垫片或双轨实现；pre-1.0 破坏性改进走 0.x.0 minor 并在 CHANGELOG 写明升级说明
- 记录　长期规范只沉淀稳定规则与契约，一次性基线数字放任务目录 research/baseline.md
- 记录　ToolCallStatus 与 tool part status 在 S2 共用同一 6 态联合，定义于 src/chat/streamReducer.ts 并由 src/index.ts 导出
- 记录　S8 发版前对照 git log v0.10.0..HEAD 补登 CHANGELOG.md Unreleased 遗漏条目
- 待办　执行 Step 1：Sources + safeHref
- 待办　随后执行 Step 2：原地重写 createChatStreamReducer 为有序 parts 模型 + groupChatParts


## Session 21: AI Agent 组件迭代 Step 1：Sources 与 safeHref
<!-- nonllis:session 21 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step1-sources · **Branch**: `master`
- 摘要　新增 Sources 引用来源组件与 safeHref URL 白名单纯函数，完成五件套同步、浏览器验收与独立只读评审。
- 提交　`9b2200880b796d978795695c77e6e89ba64d91a6` feat(agent): 新增 Sources 引用来源组件与 safeHref URL 白名单
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm test 通过（56 个测试文件 / 654 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　pnpm exec vitest run src/utils/url.test.ts src/components/ui/Sources.test.tsx src/test/llms.test.ts 通过（3 files / 19 tests）
- 验证　Orca 浏览器实测 #/components/sources 通过（直达、折叠/受控交互、javascript: 降级纯文本、320px 无横向溢出、浅色/深色可读）
- 验证　独立只读评审通过（acp_delegate reviewer del_6z9vvr_ygy4，无阻断缺陷）
- 复核　independent review (acp_delegate reviewer del_6z9vvr_ygy4 (/tmp/acp-delegate/del_6z9vvr_ygy4.out)): 独立只读评审（runId del_6z9vvr_ygy4）逐条核对 safeHref 白名单与绕过防护、Sources 契约与窄屏/无障碍/语义 token 不变量、五件套同步（含 llms.txt 双向锁与 agent-ui.md applies-to）及工作区边界，并独立复跑 typecheck、窄跑测试与全量 pnpm test（56 files / 654 tests），结论为通过且无缺陷；实现者另完成 pnpm -C docs build 与 Orca 浏览器 320px/明暗主题实测。
- 记录　safeHref 仅放行 http:/https:/mailto: 与站内相对路径（含 //host），非法 URL 降级纯文本不渲染 <a>
- 记录　SourceItem 命名保留便于后续 InlineCitation 复用；不引入 zod 或新运行时依赖
- 记录　不修改既有组件与流式状态机，提交仅含本任务路径
- 待办　执行 Step 2：原地重写 createChatStreamReducer 为有序 parts 模型 + groupChatParts


## Session 22: AI Agent 组件迭代 Step 2：有序 parts 流式状态机与 groupChatParts
<!-- nonllis:session 22 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step2-parts-reducer · **Branch**: `master`
- 摘要　原地重写 createChatStreamReducer 为有序 parts 模型与共享 6 态 ToolCallStatus，新增 groupChatParts 纯分组函数，完成五件套、破坏性变更说明与独立评审。
- 提交　`feb42439cfad79e63699bbf18407c558b47f1f50` refactor(agent): 聊天流式状态机改为有序 parts 模型并新增 groupChatParts
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm exec vitest run src/chat/streamReducer.test.ts src/chat/groupChatParts.test.ts src/test/llms.test.ts 通过（3 files / 30 tests）
- 验证　pnpm test 通过（57 个测试文件 / 661 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　独立只读评审通过（acp_delegate reviewer del_6zqs8s_utnt，无缺陷）
- 复核　independent review (acp_delegate reviewer del_6zqs8s_utnt (/tmp/acp-delegate/del_6zqs8s_utnt.out)): 独立只读评审（runId del_6zqs8s_utnt）逐条核对纯函数纪律与确定性、ToolCallStatus 6 态与 tool 六 phase 语义、flush-before-structural-event 与终态生命周期、groupChatParts 连续相邻分组与 active/hasError、旧 API 清理及五件套同步，并独立复跑 tsc --noEmit，结论为通过且无缺陷；实现者全量验证 pnpm typecheck、pnpm test（57 files / 661 tests）、pnpm -C docs build 均 exit 0。评审提出的 P3 可选建议（幂等 tool 事件后复用 flushed.parts 数组引用）不影响验收。
- 记录　保留 src/chat/streamReducer.ts 路径与 createChatStreamReducer 工厂名，原地切换为有序 parts 模型，不留旧 API shim 或双轨实现
- 记录　ToolCallStatus 6 态在 src/chat/streamReducer.ts 定义并由根入口导出，供后续 ToolCall / ApprovalCard 共用
- 记录　flush-before-structural-event 为硬不变量；done 不再全量覆盖 content，未终结工具在 finalize 标 error「已中断」
- 记录　groupChatParts 独立落在 src/chat/groupChatParts.ts，只合并连续相邻同类 part，汇总 active / hasError
- 待办　执行 Step 3：ToolCall 组件（status 直接共用 ToolCallStatus，无适配函数）
- 待办　随后执行 Step 4：Reasoning 思考折叠组件


## Session 23: AI Agent 组件迭代 Step 3：ToolCall 工具调用卡
<!-- nonllis:session 23 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step3-tool-call · **Branch**: `master`
- 摘要　新增 ToolCall 工具调用卡，直接复用 ToolCallStatus 6 态，完成五件套、窄屏浏览器验收与独立评审。
- 提交　`35bbeeff53e0a583ea90ed952c210f1c7d5eb0fc` feat(agent): 新增 ToolCall 工具调用卡并复用 ToolCallStatus
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm exec vitest run src/components/ui/ToolCall.test.tsx src/test/llms.test.ts 通过（2 files / 19 tests）
- 验证　pnpm test 通过（58 个测试文件 / 677 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　Orca 浏览器实测 #/components/tool-call 通过（直达、6 态与折叠/受控交互、320px 无横向溢出、浅色/深色可读）
- 验证　独立只读评审通过（acp_delegate reviewer del_6zz4ll_r6rw，无缺陷）
- 复核　independent review (acp_delegate reviewer del_6zz4ll_r6rw (/tmp/acp-delegate/del_6zz4ll_r6rw.out)): 独立只读评审（runId del_6zz4ll_r6rw）逐条核对 ToolCallStatus 类型复用、6 态徽标与文案、受控/非受控折叠、inputText 原样渲染、JsonView/error/children 分支、语义 token 与窄屏布局、五件套同步及工作区边界，结论为通过且无缺陷；实现者全量验证 pnpm typecheck、pnpm test（58 files / 677 tests）、pnpm -C docs build 均 exit 0，并完成 320px 明暗主题浏览器实测。
- 记录　ToolCall.status 直接 import type 复用 src/chat/streamReducer 的 ToolCallStatus，无第二套枚举或适配函数
- 记录　statusLabels 逐键浅合并；input-streaming 原始 inputText 直接 <pre> 渲染，不二次 JSON.stringify
- 记录　窄屏隐藏 summary chip 并允许折叠行换行，保证工具名与徽标完整可读；不新增图标或 actions 按钮
- 待办　执行 Step 4：Reasoning 思考折叠组件
- 待办　随后执行 Step 5：Message + MessageList + useStickToBottom 调整


## Session 24: AI Agent 组件迭代 Step 4：Reasoning 思考折叠组件
<!-- nonllis:session 24 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step4-reasoning · **Branch**: `master`
- 摘要　新增 Reasoning 思考过程折叠块，以用户操作优先的状态机管理流式自动展开与延迟收起，完成五件套、浏览器验收与独立评审。
- 提交　`0d2b25d7605407518910ee91d1b64a6f178024ea` feat(agent): 新增 Reasoning 思考过程折叠组件
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm exec vitest run src/components/ui/Reasoning.test.tsx src/test/llms.test.ts 通过（2 files / 15 tests）
- 验证　pnpm test 通过（59 个测试文件 / 689 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　Orca 浏览器实测 #/components/reasoning 通过（自动展开→耗时 2 秒→延迟 1000ms 收起、受控与自定义 formatDuration、320px 无横向溢出、浅色/深色可读）
- 验证　独立只读评审通过（acp_delegate reviewer del_706nzv_autc，无阻断缺陷）
- 复核　independent review (acp_delegate reviewer del_706nzv_autc (/tmp/acp-delegate/del_706nzv_autc.out)): 独立只读评审（runId del_706nzv_autc）逐条核对 Reasoning 契约、用户优先状态机、受控请求语义、程序化 toggle 回响过滤、定时器清理、耗时展示及五件套同步与工作区边界，结论为通过且无缺陷；实现者全量验证 pnpm typecheck、pnpm test（59 files / 689 tests）、pnpm -C docs build 均 exit 0，并完成 320px 明暗主题与自动延迟收起浏览器实测。评审提出的 P3 可选建议（autoClose/autoCloseDelay 动态变更不重置已启动定时器）不在 PRD 要求内。
- 记录　自动展开只作用于本次由组件自动展开的块；任何用户折叠操作立即取消待执行自动收起并停止后续自动改动
- 记录　以 next === expanded 过滤程序化 <details open> 触发的原生 toggle 回响，避免误判为用户操作
- 记录　受控 open 下组件不私自改状态，只通过 onOpenChange 发出自动展开/收起请求，不持有内部定时器
- 待办　执行 Step 5：Message + MessageList + useStickToBottom 调整
- 待办　随后执行 Step 6：ApprovalCard 审批回执组件


## Session 25: AI Agent 组件迭代 Step 5：Message、MessageList 与 useStickToBottom 调整
<!-- nonllis:session 25 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step5-message-list · **Branch**: `master`
- 摘要　理顺 useStickToBottom 默认 auto 跟随与 onStuckChange，新增 Message/MessageList 消息壳与滚动列表壳，完成五件套、浏览器验收与独立复评。
- 提交　`444511e9d6ec4f66862356f7161c4d628bcedb2e` feat(agent): 新增 Message/MessageList 并理顺 useStickToBottom
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm exec vitest run src/components/ui/MessageList.test.tsx src/test/llms.test.ts 通过（2 files / 9 tests）
- 验证　pnpm exec vitest run src/hooks/useStickToBottom.test.tsx src/components/ui/Message.test.tsx src/components/ui/MessageList.test.tsx src/test/llms.test.ts 通过（4 files / 26 tests）
- 验证　pnpm test 通过（61 个测试文件 / 702 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　Orca 浏览器实测 #/components/message 与 #/components/message-list 通过（回到底部按钮调用 stick('smooth')、追加消息与空态、320px 无横向溢出、浅色/深色可读）
- 验证　独立只读评审通过（初评 del_70t08n_7fe3 + 修复后复评 del_70vybf_99w3，无缺陷）
- 复核　independent review (acp_delegate reviewer del_70vybf_99w3 (/tmp/acp-delegate/del_70vybf_99w3.out)): 独立只读评审（初评 del_70t08n_7fe3 发现 P3 按钮位置与文档描述不一致，修复后复评 del_70vybf_99w3）逐条核对 useStickToBottom 新契约、Message/MessageList 实现与测试、五件套同步及工作区边界，结论为通过且无缺陷；实现者全量验证 pnpm typecheck、pnpm test（61 files / 702 tests）、pnpm -C docs build 均 exit 0，并完成两个文档页的 320px 明暗主题与滚动交互实测。
- 记录　useStickToBottom 自动跟随默认 behavior='auto'，stick(behavior?) 可传 'smooth'，onStuckChange 仅在跟随布尔值翻转时触发；不为归档消费方保留旧 smooth 默认行为 shim
- 记录　Message 用 from 不用 role，assistant 通栏不限窄宽以容纳表格与代码块
- 记录　MessageList 悬浮「回到底部」按钮置于右下角（justify-end pr-3），与 PRD/spec/CHANGELOG/llms.txt 一致
- 待办　执行 Step 6：ApprovalCard 审批回执组件
- 待办　随后执行 Step 7：AgentSteps 计划/步骤列表


## Session 26: AI Agent 组件迭代 Step 6：ApprovalCard 审批回执组件
<!-- nonllis:session 26 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step6-approval-card · **Branch**: `master`
- 摘要　新增 ApprovalCard 人工审批与回执卡，状态对齐 ToolCallStatus 子集，完成焦点语义、五件套、浏览器验收与独立复评。
- 提交　`a6bc84eb4478170851be435b805af165f5c5b4b6` feat(agent): 新增 ApprovalCard 人工审批与回执卡
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm exec vitest run src/components/ui/ApprovalCard.test.tsx src/test/llms.test.ts 通过（2 files / 14 tests）
- 验证　pnpm test 通过（62 个测试文件 / 713 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　Orca 浏览器实测 #/components/approval-card 通过（点击允许后焦点移到回执 div、外部推送完成不抢输入框焦点、320px 无横向溢出、浅色/深色可读）
- 验证　独立只读评审通过（初评 del_7110vx_7zpf + 示例修复后复评 del_714cvs_614a，无缺陷）
- 复核　independent review (acp_delegate reviewer del_714cvs_614a (/tmp/acp-delegate/del_714cvs_614a.out)): 独立只读评审（初评 del_7110vx_7zpf 指出示例演示不足，修复后复评 del_714cvs_614a）逐条核对 ApprovalStatus 与 ToolCallStatus 一致性、request/回执态切换、焦点语义与 4 条焦点测试、五件套同步及工作区边界，结论为通过且无缺陷；实现者全量验证 pnpm typecheck、pnpm test（62 files / 713 tests）、pnpm -C docs build 均 exit 0，并完成 320px 明暗主题与两条焦点路径浏览器实测。
- 记录　ApprovalStatus 使用 ToolCallStatus 的四个对应成员逐字命名，tool part 状态可直接传入，无映射适配器
- 记录　用户点击卡片按钮触发状态离开 request 时以 pendingFocusRef 聚焦回执容器（tabIndex=-1）；外部流式推送改变 status 不抢输入框焦点
- 记录　文档示例提供「外部推送完成（不抢焦点）」按钮（onMouseDown preventDefault）真实演示焦点语义
- 待办　执行 Step 7：AgentSteps 计划/步骤列表
- 待办　随后执行 Step 8：全链路 parts 聊天示例 + v0.11.0 发版


## Session 27: AI Agent 组件迭代 Step 7：AgentSteps 计划/步骤列表
<!-- nonllis:session 27 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step7-agent-steps · **Branch**: `master`
- 摘要　新增 AgentSteps 计划/步骤列表，含 5 态显式 status、进度条与 maxVisible 折叠，完成五件套、浏览器验收与独立复评。
- 提交　`5d13c19f87128138408713d897b19943fed323f3` feat(agent): 新增 AgentSteps 计划/步骤列表组件
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm exec vitest run src/components/ui/AgentSteps.test.tsx src/test/llms.test.ts 通过（2 files / 12 tests）
- 验证　pnpm test 通过（63 个测试文件 / 722 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　Orca 浏览器实测 #/components/agent-steps 通过（展开/收起其余步骤、进度条 2/5→3/5、320px 无横向溢出、浅色/深色可读）
- 验证　独立只读评审通过（初评 del_71fol4_ao12 PASS + P3 修复后复评 del_71jgl7_muws PASS，无缺陷）
- 复核　independent review (acp_delegate reviewer del_71jgl7_muws (/tmp/acp-delegate/del_71jgl7_muws.out)): 独立只读评审（初评 del_71fol4_ao12 PASS 提出 3 项 P3 可选改进，修复后复评 del_71jgl7_muws PASS）逐条核对 AgentSteps 契约、进度口径、5 态图标与文案、maxVisible 折叠、五件套与工作区边界，结论为通过且无缺陷；实现者全量验证 pnpm typecheck、pnpm test（63 files / 722 tests）、pnpm -C docs build 均 exit 0，并完成 320px 明暗主题与折叠/进度推进浏览器实测。
- 记录　进度口径：分母 total 排除 cancelled、分子只算 done，total=0 不渲染 progressbar
- 记录　5 态同时由图标与可读状态文案承载；标题与 description 补 wrap-anywhere 防 320px 长无空格串溢出
- 记录　maxVisible 超出时显示前 N 条、其余放进 Disclosure 折叠，statusLabels 逐键浅合并
- 待办　执行 Step 8：全链路 parts 聊天示例 + v0.11.0 发版（需单独授权 tag）


## Session 28: AI Agent 组件迭代 Step 8：全链路示例、v0.11.0 发版与 Releases 补充
<!-- nonllis:session 28 -->

- **Date**: 2026-12-28 · **Task**: 12-28-ai-agent-step8-release · **Branch**: `master`
- 摘要　新增全链路 AgentChat 示例，补全 CHANGELOG 遗漏并发布 v0.11.0，推送 master/tag 并补齐 13 个历史 Releases 与 v0.11.0 Release。
- 提交　`6957228c0163637d7f892765d3ce3c94c0c008e9` release(agent): 全链路 Agent 聊天示例与 v0.11.0 发版
- 验证　pnpm typecheck 通过（tsc --noEmit，exit 0）
- 验证　pnpm test 通过（63 个测试文件 / 722 个用例全绿）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　Orca 浏览器实测 #/components/agent-chat 通过（允许/拒绝两条审批路径、Markdown 表格、Sources、AgentSteps 4/4、停止与重放、320px 无横向溢出、浅色/深色可读）
- 验证　GitHub Releases 核对通过（gh release list 共 19 条；v0.11.0 为 Latest，正文与 CHANGELOG 0.11.0 段一致；13 个历史 tag 已补齐）
- 验证　独立只读评审通过（初评 del_71to46_61z3 PASS + P3 修复后复评 del_71xhqw_hi85 PASS，无缺陷）
- 复核　independent review (acp_delegate reviewer del_71xhqw_hi85 (/tmp/acp-delegate/del_71xhqw_hi85.out)): 独立只读评审（初评 del_71to46_61z3 PASS 指出示例步骤状态 P3，修复后复评 del_71xhqw_hi85 PASS）逐条核对 AgentChatExample 真实 reducer + groupChatParts 链路、审批允许/拒绝与步骤状态、README 职责划分、CHANGELOG 0.11.0 与破坏性升级说明、package.json 0.11.0 及 13 个历史 Release 补充方案，结论为通过且无缺陷；实现者全量验证 pnpm typecheck、pnpm test（63 files / 722 tests）、pnpm -C docs build 均 exit 0，并完成允许/拒绝两条审批路径与 320px 明暗主题浏览器实测。
- 记录　CHANGELOG 对照 git log v0.10.0..HEAD 补登 FileUpload、Toast 位置/滑动/异步堆叠、DataTable TanStack v9 + P0–P2 后收口为 0.11.0（2026-12-28），集中列破坏性变更与升级说明
- 记录　package.json version 升 0.11.0，本地及远端打 tag v0.11.0 指向发版提交 6957228，并推送 master 以支持 GitHub Release
- 记录　按 CHANGELOG 对应版本段为 13 个历史 tag 补建 Release，并新建 v0.11.0（Latest）；CHANGELOG 有 0.9.0 段但仓库无 v0.9.0 tag，未补建历史 tag
- 记录　示例用真实 createChatStreamReducer + groupChatParts 驱动，审批暂停时步骤 3 显示进行中，允许后完成、拒绝后取消
- 待办　（条件触发）Step 9：Markdown 流式性能/半截语法优化，需先达到性能或消费方反馈触发线
- 待办　（远期储备）Step 10：Generative UI Catalog 契约与渲染器，需 ≥2 个真实消费方需求


## Session 29: P0 文档清单补登与 Toast 堆叠交互收口
<!-- nonllis:session 29 -->

- **Date**: 2026-12-29 · **Task**: 12-29-p0-docs-and-toast-cleanup · **Branch**: `master`
- 摘要　收口 ToastProvider 堆叠动效并将展开按钮固定在堆叠外侧（补 7 个回归用例），补全 README 漏登的 12 个组件行及 llms.txt/注释 37 图标清单，写入 CHANGELOG Unreleased。
- 提交　`a899fab69924b83fb85a7e738a52b73a20dab482` feat(toast): 收口堆叠动效与展开按钮外侧固定并补全清单文档
- 验证　pnpm typecheck 通过（exit 0）
- 验证　pnpm test 通过（63 个测试文件 / 729 个用例全绿，含新增 7 个 Toast 堆叠结构用例与 llms.test.ts）
- 验证　pnpm -C docs build 通过（tsc --noEmit && vite build，exit 0）
- 验证　Orca 浏览器实测（生产构建 preview）#/components/toast-provider 通过：直达加载、顶部/底部堆叠按钮均在外侧固定端且展开前后坐标零位移、后两层各露 8px 边缘、键盘 focus+Enter 切换 aria-expanded、明暗主题可读、320px 视口无横向溢出（scrollWidth=305）
- 复核　independent review (acp_delegate reviewer del_86nhky_9z45 (/tmp/acp-delegate/del_86nhky_9z45.out)): 独立只读复审通过（DONE PASS）：MoneyInput 与 QuantityInput 默认值描述同源码一致，README 补登的 12 个组件描述准确，llms.txt 名单与 src/icons.tsx 的 37 个图标集合相等，src/index.ts 公开导出签名与 package.json 版本均未变化，Toast 按钮 DOM 顺序、折叠露边与计时暂停逻辑及新增回归测试有效，样式全用语义 token 与 motion-safe 且无新增依赖。工作提交在受审的 7 个 Planned Paths 之外仅包含本任务目录的 prd.md、task.json、research/verification.md 三个管理文件，产品代码与文档补丁与受审版本一致。评审来源 acp_delegate reviewer del_86nhky_9z45。
- 记录　采用 Q1A：保留并收口 ToastProvider 既有未提交改动，不回退
- 记录　修复原未提交改动中顶部堆叠 toggle 位于 list 之后导致的位置内侧/跳动问题：统一在 list 前渲染 toggle（flex-col 贴顶、flex-col-reverse 贴底），保持公开 props 与类型签名不变
- 记录　只记入 CHANGELOG 的 ## Unreleased，不改版本号、不打 tag、不 push、不发 GitHub Release
- 记录　不新增 .nonllis/spec/ 条目：Toast 展开交互契约已写入 README 与 llms.txt 并由单测锁定
- 记录　DataTable Safari/Firefox 跨浏览器验证因本机 Linux 无 Safari 不在本任务验收范围，保留为未验证欠账
- 待办　下一步（按既定顺序）：为 InlineCitation 行内引用气泡单独立项并撰写 PRD（先定义正文引用锚点与 SourceItem 的映射契约、复用 safeHref），获批后再实施
- 待办　后续第三步：评估将 docs/src/ThemePaletteSelect.tsx 与 docs/src/CustomPaletteDialog.tsx 下沉为包内公开组件（需先决策是否进根入口与 labels 契约）
- 待办　Step 9 Markdown 流式性能/半截语法优化与 Step 10 Generative UI Catalog 仍按原触发门槛储备，不提前实施
- 待办　遗留环境欠账：DataTable 虚拟滚动/树形等在 Safari 与 Firefox 的浏览器验证（需在具备对应浏览器的环境补测）


## Session 30: 新增 InlineCitation 行内引用气泡组件
<!-- nonllis:session 30 -->

- **Date**: 2026-12-29 · **Task**: 12-29-inline-citation · **Branch**: `master`
- 摘要　新增 InlineCitation 行内引用气泡（复用 SourceItem/safeHref/Radix Popover）并为 Markdown 增加可选 citations 自动接管正文 [n] 锚点，同步五件套与 agent-ui 规范，独立评审通过后完成本地提交。
- 提交　`9bcaddb61f8943ac591d7c9bbe9735f747aee13f` feat(inline-citation): 新增 InlineCitation 与 Markdown citations 引用锚点
- 验证　pnpm typecheck passed (exit 0)
- 验证　pnpm test passed (exit 0, 65 files / 751 cases including InlineCitation, markdownCitations, Markdown citations and llms lock)
- 验证　pnpm -C docs build passed (exit 0, tsc --noEmit && vite build)
- 验证　Browser verification passed on Chromium production preview #/components/inline-citation: click/Tab/Enter/Space/Esc focus restore, outside click close, streaming partial [1 completion, controlled open, javascript:/data: degraded without anchor, light/dark contrast, 320px no page overflow and popover right=305
- 复核　independent review (acp_delegate reviewer runId=del_87bb32_ci1z，报告文件 /tmp/acp-delegate/del_87bb32_ci1z.out（首行 DONE PASS）): 全新独立只读 reviewer 评审通过：InlineCitation 与 Markdown citations 实现符合已定稿 PRD（Q1A+Q2B）与 agent-ui/component-docs 规范，五件套与 applies-to 同步准确，未发现阻断或需修改的问题；评审者本人复跑 tsc、全量 pnpm test（751 用例）与 pnpm -C docs build 均退出码 0，核对补丁范围精确且未做任何写操作。
- 记录　采用 Q1A 单组件 InlineCitation（props 传 sources/index/label，复用 SourceItem 与已装 @radix-ui/react-popover，零新增运行时依赖），不拆 AI Elements 式复合组件族
- 记录　采用 Q2B：Markdown 新增非破坏可选 citations，正文 1 基 [n] 映射 citations[n-1]，仅匹配无前导零且在范围内的安全整数，跳过 code/pre/a 子树，通过 <sup data-citation-index> 桥接渲染并剥离 node；内部工具 markdownCitations.ts 与 sourceMeta.ts 不进根入口 barrel
- 记录　本任务只记 CHANGELOG Unreleased，不改 package.json 版本号（仍为 0.11.0）、不打 tag、不 push；DataTable 与 InlineCitation 的 Safari/Firefox 跨浏览器复测保留为已知未验证项（本机无 Safari）
- 待办　按用户已批准的顺序推进第 3 项：评估并把文档站现成的主题配色选择器（docs/src/ThemePaletteSelect.tsx）与自定义配色编辑器（docs/src/CustomPaletteDialog.tsx）下沉进包（先立项写 PRD，等用户批准后再实施）
- 待办　后续发版（如 v0.11.1 / v0.12.0）需另获用户授权，并先在 CHANGELOG 汇总 Unreleased 中的 Toast、文档补登、InlineCitation 与 Markdown citations 变更


## Session 31: 下沉主题配色选择器与自定义配色弹层进包
<!-- nonllis:session 31 -->

- **Date**: 2026-12-29 · **Task**: 12-29-theme-palette-controls · **Branch**: `master`
- 摘要　将 ThemePaletteSelect（Q2A 一体式）与 CustomPaletteDialog 下沉为 @non/ui 公开组件，去掉 docs 存储键与外部 CSS 耦合、内建会话重开草稿重置与打开者焦点归还，文档站页头改用包内组件并清理旧实现，经独立复审（修复首轮页头提示条与订阅挂载问题后全新上下文复审）通过并本地提交。
- 提交　`a924e2d9bdb38cf67dca76f1ac65d5b7cd27b583` feat(theme): 下沉 ThemePaletteSelect 与 CustomPaletteDialog 配色控件进包
- 验证　pnpm typecheck passed (exit 0)
- 验证　pnpm test passed (exit 0, 67 files / 775 cases including CustomPaletteDialog, ThemePaletteSelect, tokens.css swatch lock and llms lock)
- 验证　pnpm -C docs build passed (exit 0, tsc --noEmit && vite build)
- 验证　Browser verification passed on Chromium production preview: header preset switch/persistence/mode memory, 8 preset-mode combos contrast > 4.5, preview root isolation, two-group drafts keep-open/save close, no-key session reset, focus return, header and example multi-instance sync, 8-combo inheritance, 320px header no overlap and bottom sheet fit, storage-failure absolute notices leave header geometry unchanged and all notices inside viewport
- 复核　independent review (acp_delegate reviewer 复审子代理 runId=del_894tcf_myj1（全新独立线程，结果报告 /tmp/acp-delegate/del_894tcf_myj1.out）；此前首轮子代理 runId=del_88t5fj_1qa0 提出的两项改进点已由本复审确认修复): 全新独立只读复审结论为通过。核对范围覆盖两个新组件与其单测、色点与令牌文件主色同步锁测试及测试配置、根入口导出、文档站页头迁移与冗余样式清理、两个示例页、文档五件套与主题配色规范，全部符合已定稿方案与规范约定。页头提示卡片锚定浮出且不占布局高度，桌面与窄屏实测页头矩形在提示出现前后完全一致、提示均在视口内可点击；弹层配色订阅常驻外层，每次重开草稿均干净初始化。复审者本人复跑类型检查、全量测试（67 个测试文件共 775 个用例）与文档站类型检查，全部以退出码 0 通过，候选改动路径清单与版本约束核对无误。
- 记录　采用 Q1A + Q2A：ThemePaletteSelect 与 CustomPaletteDialog 一起下沉，前者为内置编辑按钮与弹层的一体式组件；存储键可配且默认包内 theme/theme-palettes，文档站传 non-ui-docs-* 并删除两份旧实现与冗余样式
- 记录　CustomPaletteDialog 外层常驻调用 useThemePalette、每次 open 为真才挂载会话子组件，实现无需外部 key 的草稿与有效预览自动重置，并在关闭后归还焦点给打开前捕获的元素
- 记录　提示卡片用 absolute 锚定在 relative 容器下方浮出（非 fixed、不占文档流高度，宽度上限随容器约束），页头固定高度保持不变；预设色点常量放在 theme/palettes.ts 内部模块不进根导出，配测试配置仅放行 tokens.css 原文读取的漂移锁单测
- 记录　配色控件归属 theme-palettes.md 规范并同步 index.md 索引；根入口额外导出纯类型 ThemeActivePalette，零新增依赖、零新增 CSS 子路径、版本号仍为 0.11.0
- 待办　最初建议的三步推进顺序已全部完成：P0 文档补登与 Toast 收口、InlineCitation 与 Markdown citations、主题配色控件下沉均已入库归档。后续是否发版（如 0.11.1 或 0.12.0）需用户另行授权，发版前汇总 Unreleased 全部条目并按主题配色规范复核首屏预加载键配置
- 待办　跨浏览器欠账：DataTable 虚拟滚动/树形与本次配色控件、InlineCitation 的 Safari 与 Firefox 实测仍未覆盖（本机 Linux 无 Safari），需在具备对应浏览器环境时补测
- 待办　既有未跟踪文件 .nonllis/.gitignore、.openidea/、AGENTS.md 保持原样未提交，由用户决定是否纳管


## Session 32: ChatComposer 支持空输入纯附件发送
<!-- nonllis:session 32 -->

- **Date**: 2026-12-29 · **Task**: 12-29-chat-composer-attachment-only · **Branch**: `master`
- 摘要　ChatComposer 新增 hasAttachments 支持无正文时点击或按 Enter 发送附件，同步回归测试、示例和说明。
- 提交　`74afddc677f61918ee8d37b37c7b1bdb7622fbf5` feat(chat-composer): 支持无正文时发送附件
- 验证　pnpm typecheck 通过
- 验证　pnpm exec vitest run src/components/ui/ChatComposer.test.tsx src/test/llms.test.ts 43 项通过
- 验证　pnpm test 782 项通过
- 验证　pnpm -C docs build 通过
- 验证　Chromium 1100px 浅色及 320px 明暗主题附件增删、点击与 Enter、停止、回执、复制及宽度检查通过
- 复核　independent review (/root/review_attachment_only (ec65452620302fbdb8ecff1000441564470397e9e9d3be8d47706e1d60aef954)): 独立评审通过，核对纯附件提交逻辑、交互边界、测试、示例、说明及任务范围。
- 记录　由调用方提供可发送附件状态，避免从展示插槽误判。组件契约已在 JSDoc、测试和文档明确，无需新增通用规范。
- 记录　改前 4 项回归测试失败，改后全部通过。实现及独立评审各派发一次，评审通过，无返工。
