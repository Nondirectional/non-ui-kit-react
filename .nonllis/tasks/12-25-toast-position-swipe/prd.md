# 为 Toast 增加位置配置和滑动关闭

## Goal
让应用能选定消息堆叠位置，让鼠标和触屏用户能横向滑走单条消息。

## Requirements
- src/components/ui/ToastProvider.tsx:47,99,128 和 src/index.ts:104 支持 Provider 六种位置和滑动开关，默认顶部居中、开启横滑。底部从下向上展开，运行时切换位置保留消息和剩余时间。
- src/components/ui/ToastProvider.tsx:175-268 跟随水平拖动，松手按距离或速度关闭，短拖回弹。保留纵向滚动、点击关闭、操作按钮、键盘、异步反馈与减少动态效果。
- docs/src/examples/ToastProviderExample.tsx:83 增加六宫格位置选择和滑动示例，同步 README.md:318、llms.txt:80。仅修改 Toast 相关内容。
- 本轮限单个 Provider 一处堆叠，不增加逐条位置覆盖、纵向滑动或依赖。参考 https://github.com/emilkowalski/sonner/blob/main/src/index.tsx 。

## Acceptance Criteria
- [ ] 六个位置正确，默认兼容。切换不重置倒计时，底部最新消息靠下，展开后长列表可滚动。
- [ ] 左右拖动和快速甩动只关闭目标。短拖、取消、纵向滚动不触发点击或误关。拖动暂停、回弹续计时。禁用后保留点击、按钮、键盘和 Promise 行为。
- [ ] 扩充 src/components/ui/ToastProvider.test.tsx:153。pnpm typecheck、pnpm test、pnpm -C docs build 通过。浏览器验证桌面鼠标、320px 触屏、明暗、减少动态效果和示例复制。

## Plan
- 布局和类型（30 分钟），pnpm typecheck。
- 手势和交互测试（45 分钟），pnpm test ToastProvider。
- 文档、全量回归和浏览器验收（40 分钟），pnpm test、pnpm typecheck、pnpm -C docs build。
