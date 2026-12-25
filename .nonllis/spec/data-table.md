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
