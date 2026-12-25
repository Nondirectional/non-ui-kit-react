# P1 · 行选择、工具栏与批量操作

## Goal
为 DataTable 交付行选择、工具栏与批量操作，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务为 [p0-client](../12-25-datatable-p0-client/prd.md)。
- 用 rowKey 管理受控及非受控选中项。
- 实现本页全选、半选和禁选行。
- 提供工具栏插槽和批量操作回调。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 翻页和排序后选择跟随 ID，全选仅影响本页可选行。
- [ ] 复选框可键盘操作，半选可感知，回调提供跨页 ID，不假设所有行已加载。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 用 rowKey 管理受控及非受控选中项（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
2. 实现本页全选、半选和禁选行（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
3. 提供工具栏插槽和批量操作回调（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
