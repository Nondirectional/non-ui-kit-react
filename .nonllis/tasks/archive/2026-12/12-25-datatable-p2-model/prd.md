# P2 · 多列排序、多级表头、树形与聚合

## Goal
为 DataTable 交付多列排序、多级表头、树形与聚合，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务为 [p1-layout](../12-25-datatable-p1-layout/prd.md)。
- 增加可选多排序状态和优先级显示。
- 实现多级表头及跨度计算。
- 实现树形子行与详情展开的区分。
- 接入分组和聚合并明确分页单位。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 单排序旧 API 不变，多列排序优先级可取消或调整。
- [ ] 隐藏列后表头跨度正确，子行 ID 唯一，折叠后无残留。
- [ ] 按固定样本验证分组总计、过滤后聚合及分页行数。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 增加可选多排序状态和优先级显示（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
2. 实现多级表头及跨度计算（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
3. 实现树形子行与详情展开的区分（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 接入分组和聚合并明确分页单位（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
5. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
