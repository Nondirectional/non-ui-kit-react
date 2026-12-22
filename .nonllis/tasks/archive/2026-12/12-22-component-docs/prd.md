# 搭建组件展示站与六个组件页

Tier: large

## Goal

在仓库中搭建一个 Vite + React 组件文档站，让使用者可以预览、操作并复制 `@non/ui` 的首批六个组件示例。

## Requirements

- 在 `docs/` 搭建站点，直接消费本地 checkout 的 `@non/ui`。以 `package.json:15` 的公开导出为入口，参考 `template/src/main.tsx` 和 `template/src/index.css` 接入主题、样式与示例所需的 Provider。
- 提供分组侧栏、快速开始页和明暗主题切换。快速开始页说明依赖安装、全局样式和使用示例所需的 Provider。窄屏下也能访问导航和页面内容。
- 为 Button、Input、Select、AppDialog、DatePicker、DataTable 分别提供可直达的页面。每页展示组件用途、可交互示例和可复制的 TSX。参考 `template/src/demo/ComponentDemo.tsx:39` 的已有示例，DataTable 按 `src/components/ui/DataTable.tsx:35` 的公开受控 API 实现。
- 本轮交付范围为仓库内的文档站、六个组件页面和本地运行说明。站点应能构建为可部署到静态托管服务的产物。

## Acceptance Criteria

- [x] 按仓库说明安装依赖后，可启动开发服务器并完成站点类型检查和生产构建。展示组件来自当前 checkout。
- [x] 从分组导航可以打开六个组件页。直接打开或刷新任一组件链接会回到对应页面；浏览器前进、后退以及窄屏导航可用。
- [x] 每个组件页的可复制 TSX 与实际演示一致。点击复制后提供可感知的结果反馈。
- [x] Button 可试用常见变体并查看禁用和加载状态；Input 可输入并查看禁用状态；Select 可搜索、用键盘选择并显示所选项。
- [x] AppDialog 可打开并用按键或页面操作关闭；DatePicker 可选日期并显示所选值；DataTable 能对示例数据实际排序和分页。
- [x] 快速开始页可从导航访问。主题可切换，刷新后保留选择，组件与站点界面均应用对应的主题样式。

## Plan

1. 接入 Vite、React、Tailwind 和本地组件库（≤45 分钟）。用 `pnpm -C docs install --frozen-lockfile` 和 `pnpm -C docs dev` 验证安装与启动。
2. 实现站点布局、快速开始页、路由和示例展示区域（≤45 分钟）。在浏览器验证导航、直达链接、复制与主题。
3. 实现六个组件示例（≤45 分钟）。用 `pnpm -C docs typecheck` 和 `pnpm -C docs build` 验证代码，在浏览器验证关键交互和窄屏布局。

## Decisions

- 使用带哈希的组件链接，静态托管时可直接打开和刷新。
- 运行示例和可复制的 TSX 使用同一份源码。

## Verification

- 在临时干净目录按说明使用两份 lockfile 安装并完成静态构建。
- 组件库通过 `pnpm typecheck` 以及 `pnpm test`（393 项）。文档站通过 `pnpm -C docs typecheck` 和 `pnpm -C docs build`。
- Chromium 在 Vite 开发站和静态托管子路径检查六页的直达、刷新、前进后退、复制、主题持久化和 360px 导航。静态站浏览器测试覆盖全部六个组件的关键交互。
- 在独立 Vite + React 项目中使用快速开始的安装命令和配置，验证开发环境能渲染带样式的 Button，且生产构建通过。
- Chromium 复测弹窗各关闭入口的焦点恢复、移动端重选当前页的焦点位置、长文本换行，以及连续复制成功和失败的状态反馈。
