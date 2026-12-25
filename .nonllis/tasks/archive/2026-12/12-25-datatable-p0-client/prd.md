# P0 · 本地排序、分页和类型增强

## Goal
为 DataTable 交付本地排序、分页和类型增强，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务为 [p0-core](../12-25-datatable-p0-core/prd.md)。
- 新增显式本地模式与类型安全的 accessor。
- 实现数字、中文及计算列排序。
- 实现分页切片、页码重置与越界修正。
- 改写商品示例并保留受控示例。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 默认模式维持原行为，本地模式传完整数据即可使用。
- [ ] 按原始值排序，中文使用 zh-CN，原数组不变。
- [ ] 排序或修改每页条数回首页，数据缩减后不显示越界空页。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 新增显式本地模式与类型安全的 accessor（≤45 分钟）。验证 `pnpm typecheck`
2. 实现数字、中文及计算列排序（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
3. 实现分页切片、页码重置与越界修正（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 改写商品示例并保留受控示例（≤45 分钟）。验证 `pnpm --dir docs build`
5. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
