# P0 · 本地排序、分页和类型增强

遵循[父任务设计](../12-25-datatable-tanstack/design.md)。

本地模式允许仅指定 pageSize，自动推导 total。为比较器提供原始值，保持旧 render(row) 签名。商品示例移除手写 sort 和 slice。
