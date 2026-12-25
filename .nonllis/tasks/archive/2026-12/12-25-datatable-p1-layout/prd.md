# P1 · 固定表头、固定列、密度与展开行

## Goal
为 DataTable 交付固定表头、固定列、密度与展开行，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务为 [p1-filter](../12-25-datatable-p1-filter/prd.md)。
- 验证滚动容器并实现固定表头。
- 实现左右固定列和宽度偏移。
- 增加密度选择。
- 实现按 ID 展开的详情行。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 窄屏横滚和限高纵滚下固定区域不遮挡，明暗主题均可读。
- [ ] 密度变化、列隐藏后对齐正确，详情行跨度正确，展开按钮支持键盘和 aria-expanded。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 验证滚动容器并实现固定表头（≤45 分钟）。验证 `pnpm --dir docs build`
2. 实现左右固定列和宽度偏移（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
3. 增加密度选择（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 实现按 ID 展开的详情行（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
5. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
