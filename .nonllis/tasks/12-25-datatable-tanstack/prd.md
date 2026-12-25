# DataTable 接入 TanStack Table 并分阶段增强

## Goal
直接依赖 @tanstack/react-table v9，保留基础表格和旧调用，分批交付数据表格能力。

## Requirements
- 父任务负责路线、兼容边界与阶段验收，实现由子任务分别审批和交付。依赖关系以本表为准。
- package.json:1 与 pnpm-lock.yaml 的引擎接入归 P0 首批。保留 src/index.ts:52 的导出及 src/components/ui/DataTable.tsx:14 的既有调用。
- 不替业务请求接口，不默认持久化数据，不要求消费方直接使用引擎类型。详见 [设计](design.md)。

| 子任务 | 范围 | 前置 |
| --- | --- | --- |
| [p0-core](../12-25-datatable-p0-core/prd.md) | 接入 v9 与受控兼容 | 无 |
| [p0-client](../12-25-datatable-p0-client/prd.md) | 本地排序、分页和类型增强 | p0-core |
| [p1-selection](../12-25-datatable-p1-selection/prd.md) | 行选择、工具栏与批量操作 | p0-client |
| [p1-filter](../12-25-datatable-p1-filter/prd.md) | 全局搜索、列筛选与列显隐 | p1-selection |
| [p1-layout](../12-25-datatable-p1-layout/prd.md) | 固定表头、固定列、密度与展开行 | p1-filter |
| [p2-columns](../12-25-datatable-p2-columns/prd.md) | 列宽、列顺序与偏好持久化 | p1-layout |
| [p2-model](../12-25-datatable-p2-model/prd.md) | 多列排序、多级表头、树形与聚合 | p1-layout |
| [p2-scale](../12-25-datatable-p2-scale/prd.md) | 虚拟滚动与单元格编辑 | p2-columns、p2-model |

## Acceptance Criteria

详见[集成验收记录](acceptance.md)。

- [x] P0 旧受控示例与本地示例均通过，记录消费端体积变化。
- [x] P1 选择、过滤、布局和展开能组合使用，覆盖键盘、窄屏及明暗主题。
- [x] P2 通过列偏好、分组树形、大数据与编辑组合回归。
- [x] 逐批核对八份验收记录，归档时以任务名定位已归档材料。
- [x] pnpm typecheck、pnpm test、pnpm --dir docs build 通过，完成独立只读评审。

## Plan
1. P0 核对兼容与类型（≤45 分钟）。验证 `pnpm typecheck`
2. P1 核对交互组合（≤45 分钟）。验证 `pnpm test`
3. P2 核对规模测试和文档（≤45 分钟）。验证 `pnpm --dir docs build`
