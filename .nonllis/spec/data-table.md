---
applies-to:
  - 'src/components/ui/DataTable*.tsx'
  - 'docs/src/examples/DataTableExample.tsx'
---

# DataTable 的两种数据来源

默认或 `mode="manual"` 时，消费方负责排序和分页。第二页即使只有一条记录也要按传入顺序显示。不要根据数组长度猜测数据来源，否则可能对当前页再次切片。沿用 TableHead 和 Pagination 的事件入口，单次操作只通知一次。

`mode="client"` 接收完整数据。让 TanStack 先排序再分页，不改写输入数组。省略 pagination 展示所有行，指定 pageSize 自动计算总数。排序或修改每页条数回首页。数据缩减时修正到有效末页，数据恢复后保留修正后的页码。

```tsx
<DataTable mode="client" data={allRows} columns={columns} rowKey={rowKey} pagination={{ pageSize: 20 }} />
<DataTable data={currentRows} columns={columns} rowKey={rowKey} pagination={{ page, pageSize, total, onChange }} />
```

## 列值与类型兼容

- key 是稳定标识和默认字面量字段名。accessor(row) 提供计算值，render(row) 只管展示。金额按数字比较，中文用 zh-CN。渲染货币符号时仍须按原始数值排序。
- 保留可继承的 DataTableProps<T> 接口。组件参数接受它与 DataTableClientProps<T> 的联合类型。直接把原接口换成联合类型会让已有的 interface extends 声明报 TS2312。
- 修改时运行 pnpm typecheck 和 pnpm test src/components/ui/DataTable.test.tsx，核对继承、模式互斥、原数组追加列、受控第二页、本地排序后翻页及越界恢复。示例按[文档站规范](component-docs.md)构建验证。

## 跨页行选择

- 默认不渲染选择列。两种数据模式均支持 rowSelection。传 true 启用内部选择，传配置时 defaultSelectedKeys 仅在初始化时读取，selectedKeys 由消费方持有，onChange 上报下一份完整 ID 数组。
- rowKey 在所有页中唯一且稳定。跨页集合使用原始键，数字 1 与字符串 "1" 分别保留。不要用当前页的行对象反推完整集合，服务端分页时其他页可能尚未加载。
- 表头仅切换当前行模型中的可选行。无可选行时禁用，部分选中时 Checkbox 使用 indeterminate。isRowDisabled 限制本页交互，不会自动移除已经选中的 ID。例如第 1 页选中 A，在第 2 页全选后再取消全选，A 仍然选中。
- 工具栏 clearSelection 清空所有页。actions 的 onClick 收到全部已选 ID 的副本，操作完成后保留选择。业务需要排除已失效的 ID 时由消费方更新受控选择。
- 回归时用 Tab 聚焦、空格键切换，核对半选的 aria-checked="mixed"、禁选、排序后行身份、翻页后批量操作以及空态跨度。

## 搜索、列筛选与列显隐

- searchable 开启跨列搜索，Column.filterable 开启单列文本筛选。DataTableFilters 用 search 保存全局文本，columns 按原始列 key 保存非空条件。传 filters 时等待外部回写。
- 本地匹配使用原始值或 accessor 结果，忽略大小写和条件首尾空白。任一列命中全局文本且各列条件全部满足后，才参与排序、分页和当前页全选。隐藏列仍参与匹配。清空筛选保留排序、列显隐和跨页选择。
- 条件改变时本地回首页，总数取过滤后、分页前的行数。加载骨架使用空行模型，不能用它修正页码。筛选期间加载时暂不显示分页条，数据就绪后再校正。
- 手动模式配置 onFiltersChange 后才显示筛选控件。它只上报完整条件，消费方决定请求和重置页码的时机。测试应在输入不匹配的条件后、清空前断言本页行序、总数和分页回调次数。
- columnVisibility 只影响展示。表头、数据行、骨架和空态共用可见列集合，选择列单独计入跨度。至少保留一个已有数据列，动态移除最后一个可见列时显示剩余首列。

## 固定布局、密度与详情

- Table 与 DataTable 共用内部 TableFrame。maxHeight 和横向滚动放在同一个容器上，避免嵌套滚动祖先导致 sticky 表头失效。stickyHeader 未指定高度时限高 360px。
- 可见数据列按 fixed 左侧、普通、右侧分组，组内顺序不变。按实际表头宽度累加偏移，保留小数。百分比列宽、内容撑宽和隐藏列都可能改变实测值。左侧的选择列、详情列随首个左固定列一起固定。
- 固定区按左侧优先、右侧从外向内的顺序分配宽度，预留 96px 滚动空间，放不下时减少固定列。固定单元格使用不透明的 surface，表头交叉处高于普通固定单元格。Tab 聚焦滚动区控件时检查实际可见性，浏览器自动滚动可能未考虑遮挡。
- densitySelector 提供 compact、normal、comfortable 三档。传 density 后由外部控制，onDensityChange 只上报。renderExpandedRow 按 rowKey 保存展开状态，详情在当前数据行之后，横跨可见数据列和辅助列，不参与排序、分页及全选。
- 验证时同时横滚和纵滚，核对明暗主题、缩窄窗口、列显隐与密度切换。用 Enter 和空格键切换详情，检查 aria-expanded、aria-controls 及跨页恢复。

## 列设置与偏好

- columnSettings 启用调宽与重排。滑块支持方向键，Column.minWidth 默认 64px、下限 40px。滑块和恢复校验共用上限 max(4096, 最小宽度 + 320)，上限不能跟随当前宽度缩小，否则 800px 缩到 799px 后无法按右键恢复。
- 首次调宽记录可见列实测宽度并使用固定表格布局。表格 minWidth 大于各列之和时，让另一列优先承接剩余空间，避免浏览器按比例拉宽刚调整的列。移动按钮只交换同一固定组内相邻可见列，选择和详情开关保留在最前。
- 仅在 columnSettings 开启且指定非空 columnStorageKey 时保存列宽、顺序和显隐。不同表使用独立标识，例如 orders 和 customers。恢复时按列 key 去重、移除失效项并补入新列。读取失败使用默认布局，写入失败仍可在当前页面操作。重置只清理本表偏好。
- 回归时先调宽再重排，隐藏一列后刷新，核对表头、数据和固定偏移。切换表标识及重置不能影响另一张表。

## 多列排序、多级表头与树形分组

- multiSort 启用有序的 TableSort[]，点击可排序列追加降序规则，再点反转，工具栏可置顶和取消。传 sorting 后等待外部回写，onSortingChange 上报完整规则。手动模式保留输入顺序。本地规则变更回首页。验证第二排序键时，让主键相同的两行按次键逆序输入，断言添加规则后两行交换。
- Column.headerPath 从外到内描述表头。每层只合并祖先路径相同且连续的可见列，实际固定边界处分开。多级表头整体固定，偏移测量最下层叶列，调宽时用 colgroup 将宽度应用到叶列。
- getSubRows 返回子行。所有层级共用全局唯一的 rowKey，数字与字符串分别保留。树形按顶层行分页，子行参与同层排序、筛选和选择，匹配后代保留祖先。收起时移除后代及其详情，详情开关与树形开关独立。
- 本地 groupBy 按顶层行的列值分组，组序采用排序后首次出现的顺序。分页总数和每页条数均按组计算。Column.aggregate(leaves) 只接收筛选后保留的原始叶行，折叠不影响合计。父行即使只剩自己也不作为叶行累计。汇总行不参与选择。

## 虚拟窗口和单元格编辑

- virtual 与 Column.edit 分别启用。virtual 默认限高 360px，估算行高 41px，视口两侧各缓冲 5 行。过滤、排序、分页、树形展开和本页全选仍依据行模型，只有渲染范围受窗口限制。
- 沿用表格的滚动容器，用完整表头高度修正窗口起点。每条记录与对应的分组汇总、详情共用一个 tbody，按行 ID 动态测高。只测数据 tr 会漏掉独立的汇总行和详情行。回归时滚到末尾，检查最后一行、固定偏移以及不同视口和缓冲区的挂载数量。
- Column.edit 从原始值初始化字符串草稿，validate(value, row) 返回非空错误文案时阻止提交。onCommit(value, row) 由使用方转换并回写数据。Enter 保存，Escape 取消，输入法组合期间忽略按键。提交中禁止重复保存，失败保留草稿以便重试。
- 每张表按带类型的行 ID 与列 key 保存草稿和错误。不能按可视行索引存储，滚动或排序会把草稿带到另一行。异步请求结束时由当前挂载的编辑器检查焦点，仍在编辑器内才恢复焦点。覆盖离屏返回后重新聚焦、用户已移到其他控件和未开启虚拟化三种情况。
