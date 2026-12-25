# Toast 交互设计

沿用 Provider 内部状态。四个方法继续返回 void，接受可选第二参数 ToastOptions，含 description?: string、duration?: number（毫秒，Infinity 常驻）、action?: { label: string, onClick: () => void }。操作按钮执行回调并关闭本条，阻止冒泡。关闭按钮有可访问名称。新增 toast.promise<T>(task: Promise<T>, messages: { loading: string, success: string, error: string }): Promise<T>，返回原任务。手写实现完整 ToastApi 的使用者需补充 promise 方法，原四方法调用无需改动。

每条持有唯一 ID，处理中的消息不计时，完成时只更新仍存在的 ID，并从结果展示开始计时。独立计时记录剩余毫秒，悬停、焦点、手动展开和页面隐藏均解除后才恢复。卸载清理计时及事件监听。

使用语义表面、前景、状态图标与 ring-focus。折叠时后层仅显示卡片边缘，通过独立的数量按钮展开，不让被遮住的按钮进入 Tab 顺序，保留新消息播报。展开时按实际内容高度排列，超高可滚动。减少动态效果时禁用位移动画。
