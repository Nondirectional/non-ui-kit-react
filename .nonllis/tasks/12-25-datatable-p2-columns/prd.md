# P2 · 列宽、列顺序与偏好持久化

## Goal
为 DataTable 交付列宽、列顺序与偏好持久化，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务为 [p1-layout](../12-25-datatable-p1-layout/prd.md)。
- 实现列宽调整与最小宽度。
- 实现列重排及键盘替代操作。
- 联动固定列偏移和列显隐。
- 提供可选的列偏好保存与重置。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 调整后列与表头对齐，固定列位置正确。
- [ ] 按表隔离偏好，缺失或失效配置安全回退，重置恢复默认，无存储环境可渲染。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 实现列宽调整与最小宽度（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
2. 实现列重排及键盘替代操作（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
3. 联动固定列偏移和列显隐（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 提供可选的列偏好保存与重置（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
5. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
