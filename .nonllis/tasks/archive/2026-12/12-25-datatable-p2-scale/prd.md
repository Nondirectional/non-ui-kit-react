# P2 · 虚拟滚动与单元格编辑

## Goal
为 DataTable 交付虚拟滚动与单元格编辑，保持已有消费者兼容。

## Requirements
- [父任务](../12-25-datatable-tanstack/prd.md) · 前置任务为 [p2-columns](../12-25-datatable-p2-columns/prd.md)、[p2-model](../12-25-datatable-p2-model/prd.md)。
- 采集大数据基线，评估虚拟化依赖。
- 实现可选虚拟窗口和动态行高测量。
- 按行列 ID 保存编辑草稿和校验状态。
- 实现提交、取消、失败恢复及焦点管理。
- 回归滚动、编辑、固定列和展开行组合。
- 入口见 src/components/ui/DataTable.tsx:14、src/index.ts:52，复用 src/components/ui/Table.tsx:31 和 Pagination.tsx（src/components/ui/Pagination.tsx:52）。
- 同步 src/components/ui/DataTable.test.tsx:1、docs/src/examples/DataTableExample.tsx:79 和 llms.txt:39。遵守 .nonllis/spec/component-docs.md。
- 仅覆盖本批功能，不提前实现后续批次，不改变基础 Table 的使用契约。
- [本批设计](design.md)

## Acceptance Criteria
- [ ] 一万行样例的挂载行数随视口及缓冲区变化，记录前后渲染数据。
- [ ] 滚出视口再返回不串行或丢草稿，Enter 提交、Escape 取消，失败可重试。
- [ ] 不直接修改入参，关闭虚拟化仍可键盘编辑。
- [ ] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. 采集大数据基线，评估虚拟化依赖（≤45 分钟）。验证 `pnpm --dir docs build`
2. 实现可选虚拟窗口和动态行高测量（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
3. 按行列 ID 保存编辑草稿和校验状态（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
4. 实现提交、取消、失败恢复及焦点管理（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
5. 回归滚动、编辑、固定列和展开行组合（≤45 分钟）。验证 `pnpm test src/components/ui/DataTable.test.tsx src/components/ui/Table.test.tsx`
6. 更新文档并验证示例（≤45 分钟）。验证 `pnpm --dir docs build`
