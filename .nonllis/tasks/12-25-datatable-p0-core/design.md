# P0 · 接入 v9 与受控兼容

遵循[父任务设计](../12-25-datatable-tanstack/design.md)。

引擎放入根 dependencies。受控排序继续走现有 TableHead 事件，避免重复绑定引擎点击处理器。仅注册核心行模型并验证手动模式。用相同构建参数对比两个最小消费入口。
