# 优化 Toast 堆叠、交互与异步反馈

## Goal
让连续消息占用更少空间，给用户充分的阅读和操作时间，并用一条消息展示异步操作全过程。

## Requirements
- src/components/ui/ToastProvider.tsx:44-114 保留顶部居中、四类语义、默认 3.5 秒及点击关闭。最新一条在前，折叠最多显示三层，支持悬停、键盘聚焦和触屏按钮展开查看全部。展开或页面隐藏时暂停，恢复后按剩余时长计时。适配窄屏、明暗配色和减少动态效果偏好。
- src/components/ui/ToastProvider.tsx:13-22、src/index.ts:98-99 增加可选描述、操作、时长和 promise 反馈。支持键盘关闭，保留原调用方式和稳定引用。
- docs/src/examples/ToastProviderExample.tsx:3、docs/src/components.ts:58、README.md:302 同步可运行示例与接口说明。
- 参考 https://github.com/emilkowalski/sonner/blob/main/src/index.tsx 和 src/state.ts。保持零新增运行时依赖，不引入全局单例、拖拽或多方位布局。

## Acceptance Criteria
- [ ] 原测试通过。新增用例覆盖连续五条、展开收起、焦点与悬停及页面隐藏重叠、剩余时间、操作仅执行一次、卸载清理。
- [ ] 异步成功和失败原位替换，提前关闭后不重现，原 Promise 的结果和错误不变。
- [ ] pnpm test、pnpm typecheck、pnpm -C docs build 通过。浏览器检查示例页明暗主题、320px、键盘和触屏操作、减少动态效果及复制。

## Plan
- 组件、动画和导出（40 分钟以内），pnpm typecheck。
- 交互与异步回归（30 分钟以内），pnpm test。
- 文档和浏览器验收（30 分钟以内），pnpm -C docs build，检查示例。
