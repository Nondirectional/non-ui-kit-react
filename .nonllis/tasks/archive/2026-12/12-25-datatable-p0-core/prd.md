# P0 · 接入 v9 与受控兼容

## Goal
为 DataTable 交付接入 v9 与受控兼容，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务无。
- 锁定旧 API 和交互回归用例。
- 直接依赖 @tanstack/react-table v9，更新 pnpm 锁文件并验证 React 19。
- 封装内部 useTable，映射列、稳定行 ID 和受控状态。
- 对比仅用 Table 与启用 DataTable 的 Vite 产物，记录体积差异。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 旧调用通过类型检查，Table 单独使用不引入引擎。
- [ ] 受控第 2 页只渲染传入行，点击仅回调一次，保持降序起步、双向切换与 aria-sort。
- [ ] 保留空态、五行骨架、横滚、对齐、字符串宽度和自定义渲染。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 锁定旧 API 和交互回归用例（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
2. 直接依赖 @tanstack/react-table v9，更新 pnpm 锁文件并验证 React 19（≤45 分钟）。验证 `pnpm typecheck`
3. 封装内部 useTable，映射列、稳定行 ID 和受控状态（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 对比仅用 Table 与启用 DataTable 的 Vite 产物，记录体积差异（≤45 分钟）。验证 `pnpm --dir docs build`
5. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
