# 验证记录：P0 文档清单补登与 Toast 堆叠交互收口

## 基线与范围

- 基点：`9f30b78da5f56ab27f20a59088e9987ce8667417`（master，v0.11.0 归档提交之后）。
- 仅改动 PRD `Planned Paths` 的 7 个文件；未跟踪的 `.nonllis/.gitignore`、`.openidea/`、`AGENTS.md` 未改动、未暂存。
- 未改 `package.json` 版本（仍为 `0.11.0`），未改 `ToastProvider` 公开 props / `ToastApi` / `ToastOptions` / `ToastPosition` 类型签名。

## 实施期发现并修复的问题

1. **原未提交 Toast 改动的顶部按钮位置缺陷（最小修复）**
   - 原未提交版本将 `{bottom && toggle}` 放在 `list` 前、`{!bottom && toggle}` 放在 `list` 后；在顶部 `flex-col` 下使按钮落在列表下方内侧并随展开下移跳动，底部 `flex-col-reverse` 下却在底侧固定，两侧不对称。
   - 修复为统一在 `list` 前渲染 `{toggle}`（`ToastProvider.tsx:184-185`）：顶部贴屏幕顶边、底部贴屏幕底边，两侧均固定在屏幕外侧。新增 6 个 position 的 DOM 顺序与 `aria-expanded` 断言防回归。
2. **README `MoneyInput` 默认值笔误（首轮独立评审 `del_86kdwv_nknq` 拦截）**
   - 初稿误写「`MoneyInput` 默认 2 位小数允许负数」，与 `MoneyInput.tsx:46`（`allowNegative = false`）相反。
   - 已改为「默认 2 位小数、默认不允许负数（可传 `allowNegative` 开启）」，并在修复后重跑全量验证。

## 命令验证（最后一次文件修改后重跑）

结果与退出码记录于本节末尾（主会话实测）：

- `pnpm typecheck` → exit 0
- `pnpm test` → exit 0（63 个测试文件全部通过；新增 7 个用例：722 → 729）
- `pnpm -C docs build` → exit 0（`tsc --noEmit && vite build`）

## 浏览器实测（生产构建 `vite preview` + Orca 内置浏览器）

页面：`http://localhost:4173/#/components/toast-provider`（直达加载成功，标题 `ToastProvider · @non/ui`）。

- **顶部居中（top-center）折叠态**：`toggle` 位于 `[16, 46]`（贴屏幕顶边 16px），首条最新卡片 `card0` 位于 `[54, 108]`（h=54），下方依次露出 `depth=1`（`[108, 116]`）与 `depth=2`（`[116, 124]`）各 8px 边缘，其余层高度为 0；折叠时仅 1 个「关闭消息」按钮，按钮文案「展开 N 条消息」、箭头朝下。
- **顶部居中展开后**：按钮 `toggleTop` 仍为 `16`（位置零位移），`aria-expanded` 变 `"true"`，全部消息恢复关闭按钮与操作按钮，顺序最新在前。
- **底部位置（bottom-right / bottom-center）**：按钮 `top=1197` 在最新主卡片 `bottom=1189` 下方（贴屏幕底边），折叠态箭头朝上；展开后按钮 `bottom` 仍为 `1227` 固定不动。
- **键盘交互**：`focus` 到 toggle 后 `keypress Enter` 正常切换展开/收起（`aria-expanded` 在 `"true"`/`"false"` 间正确切换）。
- **浅色与深色主题**：两种主题下卡片背景、边框、文字、关闭按钮与「展开/收起 N 条消息」药丸均清晰可读，层次阴影正常；测试结束后已将文档站主题恢复为「跟随系统」。
- **320px 窄屏**：设置视口宽 320 后 `window.innerWidth=320`、`document.documentElement.scrollWidth=305`（无横向溢出），Toast 堆叠矩形 `left=16, right=289, width=273` 完全在视口内；超出纵向高度时堆叠内部正常滚动。

## 未验证边界（如实保留）

- DataTable 的 Safari / Firefox 跨浏览器验证仍未执行（本机 Linux 无 Safari）；沿用此前任务记录中的已知欠账，不在本任务验收范围内。
- Toast 的触摸滑动关闭逻辑本次未改其状态机，仅在 jsdom 回归测试中覆盖，未在真实触屏设备上手测。
