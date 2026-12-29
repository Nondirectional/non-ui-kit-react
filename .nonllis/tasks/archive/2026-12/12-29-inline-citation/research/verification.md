# 验证记录：InlineCitation 与 Markdown citations

日期：2026-12-29
环境：Linux（本机 Chromium 内核，经 Orca 内置浏览器驱动）；未覆盖 Safari / Firefox（本机无 Safari，Firefox 未安装验证）。

## 1. 命令验证（最后一次代码/文档修改后执行，全部退出码 0）

- `pnpm typecheck` → exit 0（`tsc --noEmit` 通过）。
- `pnpm test` → exit 0，**65 个测试文件 / 751 个用例全部通过**（含新增 `InlineCitation.test.tsx`、`markdownCitations.test.ts` 及 `Markdown.test.tsx` 新增 `citations` 用例、既有 `Sources.test.tsx` 与 `src/test/llms.test.ts` 反向锁）。
- `pnpm -C docs build` → exit 0（`tsc --noEmit && vite build` 通过，产物含 `InlineCitationExample` chunk）。
- `git diff --stat package.json pnpm-lock.yaml docs/pnpm-lock.yaml docs/package.json` → 无输出（版本号、依赖与 lockfile 零改动）。

### 单测覆盖要点
- `InlineCitation`：空/全无效 `sources` 返回 `null`；文案优先级 `label`（非空白）> `index`（`[Math.trunc(index)+1]`）> 域名/domain/title/`labels.untitled`；多来源 `+{N-1}` 后缀；`open`（`!== undefined` 受控）/`defaultOpen`/`onOpenChange`；`labels` 逐键浅合并不丢默认 `title` 函数；`safeHref` 过滤（https 与 `//host` 新窗带 `noopener noreferrer`、相对路径与 `mailto` 当前导航、`javascript:`/`data:`/无 url 不渲染 `<a>`）；标题兜底 `title → domain → untitled`、域名去 `www.`、长文本 `truncate`/`line-clamp-2` 防溢出类；Esc 关闭并归还焦点、外部指针点击关闭（含 Radix `setTimeout(0)` 监听挂载等待）。
- `rehypeInlineCitations`（纯函数 attacher → transformer）：1 基 `[n]` → `data-citation-index=n-1`，同文本多锚点拆分；`[0]`、`[01]` 前导零、负数形态、越界、超大不安全整数、小数、半截 `[1`、非数字全部原样保留；跳过 `code`/`pre`/`a` 子树且未命中子树复用原引用；深度冻结输入下不修改输入 AST；无命中/非法 `citationCount` 原引用返回。
- `Markdown`：不传 `citations` 或传 `[]` 时 `[n]` 保持纯文本且无按钮、既有 `rehype-highlight` 计数 `memo` 测试原样通过；传入后 `[1]`/`[2]` 变为按钮且点击弹出对应 `citations[n-1]` 标题、关闭后再点另一个正常；代码块、行内代码、markdown 链接文本 `[查看 [1]](...)` 与非法序号不替换；`content="结论[1"` → `"结论[1]"` 流式 rerender 升级为按钮；代码高亮 `hljs language-js` 与锚点共存互不影响；替换后不残留 `<sup>` 包裹 `<button>`。

## 2. 浏览器实测（生产构建 `vite preview`，127.0.0.1:4179，`#/components/inline-citation`）

直达加载：URL hash 保持 `#/components/inline-citation`，页面 title 为 `InlineCitation · @non/ui`，四个示例分区全部渲染。

- **自动锚点 DOM**：第一个 `.markdown-body` 中仅生成 `[1]`、`[2]` 两个 button；行内代码 `` `const raw = "[1]"` `` 与代码块 `const literal = "代码块里的 [1] 不替换"` 保持原文且无按钮；链接文本为 `查看文档 [1]`（`<a>` 内无 button）；`[0]`、`[9]` 保留在文本中。
- **鼠标点击打开**：点击 `[1]` 后 `[role=dialog]` 出现、`aria-label="引用来源"`、触发器 `aria-expanded="true"`；展示标题「语义令牌与配色预设规范」与去 `www.` 的 `example.com`（弹层文本不含 `www.example.com`）；外链 `href="https://www.example.com/docs/design/tokens"`、`target="_blank"`、`rel="noopener noreferrer"`。
- **Tab / Esc 键盘**：打开后真实 `Tab` 键将焦点移入弹层 `<a>`（`document.activeElement.tagName === 'A'`）；真实 `Escape` 键关闭弹层、`aria-expanded` 回到 `false` 且 `document.activeElement` 精确等于原触发器按钮。
- **Enter / Space 键盘**：焦点在 `[2]` 上按真实 `Enter` 打开对应来源（相对链接 `href="/docs/components/controlled-open"`、`target` 为 `null`）；焦点在 `[1]` 上按真实 `Space` 打开 `[1]` 弹层；Esc 均正常关闭。
- **外部点击关闭**：打开气泡后用真实鼠标坐标点击页面 `h1` 非交互区域，弹层关闭。
- **流式半截补全**：点击「模拟半截 [1」后第二段 `.markdown-body` 文本变为 `模型流式输出补充说明：这条结论来自设计规范[1`（无 button，`.streaming-cursor` 存在）；点击「补全右括号 ]」后生成文本为 `[1]` 的按钮，光标消失。
- **受控 `open`**：点击外部按钮「外部按钮打开」后 `受控引用` 触发器 `aria-expanded="true"` 且弹层打开；再点「外部按钮关闭」后 `aria-expanded="false"` 且弹层消失。
- **URL 安全降级**：打开 `安全示例` 弹层标题为 `引用来源（4）`，4 个 `<li>` 中仅 **2 个 `<a>`**（`https://www.example.com/release-notes` 带 `target="_blank"` 与 `rel="noopener noreferrer"`；`/docs/internal-guide` 无 `target`/`rel`），第 3 项（`javascript:`）与第 4 项（`data:`）均渲染 `<div>` 纯文本无 `<a>`，弹层内无嵌套 `<a>`/`<button>`。
- **明暗主题**：分别在 `.dark` 去除（浅色）与存在（深色）下读取合成后的有效背景并计算 WCAG 对比度：
  - 浅色：触发器有效背景 `rgb(238,231,251)`、文字 `rgb(134,59,255)`，对比度 **4.27:1**（与包内既有 `NavItem` active 的 `bg-accent-soft text-accent` 同源 token 搭配）；弹层标题对比度 **17.75:1**，摘要 **7.56:1**（有效背景白 `rgb(255,255,255)`）。
  - 深色：触发器有效背景 `rgb(34,27,52)`、文字 `rgb(160,111,255)`，对比度 **4.88:1**；弹层标题对比度 **15.65:1**，摘要 **7.28:1**（有效背景 `rgb(16,17,20)`）。
  - 人工查看浅色、深色截图：胶囊、正文、浮层标题/域名/摘要/作者/日期清晰可读，边框与卡片层次分明，无颜色字面量或 `dark:` 分支。
- **320px 窄屏**（`viewport --width 320 --height 800`）：
  - 页面 `document.documentElement.scrollWidth = 305`、`body.scrollWidth = 305`，均 `<= 320`（弹层打开前后均不变，无页面横向溢出；页面下方源码查看器的 `<pre>` 为内部横向滚动容器，不撑破文档宽度）。
  - 窄容器（`w-52`）内触发器完全位于容器内；点击打开长文本气泡后弹层实测矩形 `left=17, right=305, width=288`（`max-width` 计算值为 `288px`），满足 `0 <= left` 且 `right <= 320`。
  - 人工查看 320px 截图：超长标题单行省略号截断、元信息行在卡片内截断、含无空格长 URL 的摘要按两行折行不溢出右边界。
- **环境清理**：实测后恢复视口与深色主题，关闭本次新建的临时浏览器标签页（`tab list` 确认 `tabs: []`，未影响任何既有标签页）；按 PID 停止 `vite preview`，端口返回连接失败（服务已停）。

## 3. 已知未验证边界
- Safari 与 Firefox 未实测（组件基于包内既有 Radix Popover 与 CSS 标准属性，跨浏览器风险与 `DatePicker`/`Select` 同源）。
