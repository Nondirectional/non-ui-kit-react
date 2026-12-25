# P1 · 全局搜索、列筛选与列显隐

## Goal
为 DataTable 交付全局搜索、列筛选与列显隐，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务为 [p1-selection](../12-25-datatable-p1-selection/prd.md)。
- 接入全局搜索和列筛选。
- 区分本地过滤和远程回调。
- 增加工具栏列显隐菜单及空态处理。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 本地先过滤再排序分页，筛选后回首页，清空恢复。
- [ ] 远程条件变更只上报，隐藏列后表头、骨架和空态跨度一致，至少保留一列。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 接入全局搜索和列筛选（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
2. 区分本地过滤和远程回调（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
3. 增加工具栏列显隐菜单及空态处理（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
