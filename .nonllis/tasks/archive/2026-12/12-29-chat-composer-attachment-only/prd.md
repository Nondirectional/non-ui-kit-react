# ChatComposer 支持空输入纯附件发送

## Goal
有可发送附件时，允许用户不写正文，直接点击发送或按 Enter 提交。

## Requirements
- 在 src/components/ui/ChatComposer.tsx:24、46 新增可选 hasAttachments，默认 false，由调用方按可发送附件状态设置。附件管理及清理由调用方负责。
- src/components/ui/ChatComposer.tsx:239–248、302 共用提交条件。纯附件调用 onSubmit('')，其他文本继续 trim。保持 disabled、busy、Shift+Enter 与 IME 行为。
- docs/src/examples/ChatComposerExample.tsx:27、87、108、149 依真实列表传参并展示纯附件结果。同步页面说明、README.md:316、llms.txt:66、CHANGELOG.md:5。沿用 src/index.ts:121 类型导出。
- 不引入文件上传、网络请求或新依赖。

## Acceptance Criteria
- [ ] 空串和纯空白在有附件时点击、Enter 均只触发一次空串回调。移除最后一个附件后禁用发送，Enter 不提交。仅提供展示插槽不放行。
- [ ] src/components/ui/ChatComposer.test.tsx:23–94 补充回归测试，验证文本、禁用、停止、忙碌时 Enter、换行与输入法行为。
- [ ] pnpm typecheck、pnpm exec vitest run src/components/ui/ChatComposer.test.tsx src/test/llms.test.ts、pnpm test、pnpm -C docs build 通过。
- [ ] 浏览器验证示例直达、添加与移除、两种发送入口、回执、复制、明暗主题及 320px 布局。

## Planned Paths
- `src/components/ui/ChatComposer.tsx`
- `src/components/ui/ChatComposer.test.tsx`
- `docs/src/examples/ChatComposerExample.tsx`
- `docs/src/components.ts`
- `README.md`
- `llms.txt`
- `CHANGELOG.md`

## Plan
1. 组件与回归测试（≤30 分钟），用 pnpm exec vitest run src/components/ui/ChatComposer.test.tsx src/test/llms.test.ts 验证。
2. 示例与说明（≤30 分钟），运行 pnpm typecheck、pnpm test、pnpm -C docs build 并按验收条件做浏览器检查。
