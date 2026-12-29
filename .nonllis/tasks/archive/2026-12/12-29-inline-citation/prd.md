# 新增 InlineCitation 行内引用气泡组件

## Goal
在 AI Agent 聊天组件系列中新增 `InlineCitation` 行内引用气泡（单组件 props 形态，复用 `SourceItem`、`safeHref` 与包内已安装的 `@radix-ui/react-popover`，零新增运行时依赖），并为 `Markdown` 新增可选 `citations` prop，自动把正文中的 `[n]` 引用锚点渲染为对应的 `InlineCitation`（不传 `citations` 时 `Markdown` 行为与输出完全不变）。

## Requirements

### 一、`InlineCitation` 组件本体（已选定 Q1A：单组件形态）

- **新建 `src/components/ui/InlineCitation.tsx` + 同目录 `InlineCitation.test.tsx`**。
- **导出的类型与 props 契约**（遵循 `agent-ui.md`：受控优先、简体中文 `DEFAULT_LABELS` + `labels` 逐键浅合并、值与类型均从根入口导出）：
  ```ts
  import type { SourceItem } from './Sources'

  export interface InlineCitationLabels {
    /** 浮层标题文案，参数为有效来源数量（默认 (n) => n > 1 ? `引用来源（${n}）` : '引用来源'） */
    title: (count: number) => string
    /** 来源缺少 title 与 domain 时的兜底标题（默认 '未命名来源'，与 Sources 一致） */
    untitled: string
  }

  export interface InlineCitationProps {
    /** 引用来源列表（复用 Sources 的 SourceItem）；空数组或全无效项返回 null */
    sources: readonly SourceItem[]
    /** 0 基引用序号：传入时默认触发器文案为 [index + 1]；未传时取首来源域名或标题 */
    index?: number
    /** 自定义触发器文本（非空白字符串时优先级最高） */
    label?: string
    /** 受控展开态（open !== undefined 即受控） */
    open?: boolean
    /** 非受控初始展开态，默认 false */
    defaultOpen?: boolean
    /** 浮层展开态变化回调 */
    onOpenChange?: (open: boolean) => void
    /** 覆盖默认文案（逐键浅合并，不丢未传键的默认函数/文案） */
    labels?: Partial<InlineCitationLabels>
    /** 只追加触发器按钮的布局类 */
    className?: string
  }
  ```
- **有效来源过滤**：`items = sources.filter((item): item is SourceItem => item != null && typeof item === 'object')`（与 `Sources` 一致，兼容运行时脏数据），`items.length === 0` 返回 `null`。
- **受控与非受控**：直接把 `open`、`defaultOpen = false`、`onOpenChange` 透传给 Radix `Popover.Root`（Radix 内建以 `open !== undefined` 判定受控，不引 `@radix-ui/react-use-controllable-state`）；受控时仅 `open` 变化改变展开态，内部交互触发 `onOpenChange`。
- **触发器（trigger）**：
  - Radix `Popover.Trigger` 配 `asChild` 包裹原生 `<button type="button">`，最终只渲染一个 button，不产生嵌套 button；保留 Radix 自动写入的 `aria-expanded`、`aria-controls`、`aria-haspopup="dialog"` 及键盘触发行为。
  - 文案规则：`label` 为非空白字符串时优先 → 否则 `index` 满足 `Number.isFinite(index) && index >= 0` 时显示 `[Math.trunc(index) + 1]` → 否则取首来源 `domainFromHref(safeHref(items[0].url)) || items[0].domain?.trim() || items[0].title?.trim()`（若仍为空兜底 `labels.untitled`）。当 `items.length > 1` 时追加后缀 `+{items.length - 1}`（如 `[1] +2` 或 `example.com +1`）。
  - 行内视觉：小字号胶囊 chip（`inline-flex max-w-40 min-w-0 items-center gap-1 rounded-full bg-accent-soft px-1.5 py-0.5 align-baseline text-[11px] leading-none text-accent` 等完整字面量类），hover 用 `hover:underline` 或边框过渡，键盘焦点 `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus`；内部文本节点 `min-w-0 truncate`。颜色只用语义 token，禁颜色字面量与 `dark:` 分支。
- **浮层卡片（content）**：
  - 用 `@radix-ui/react-popover` 的 `Popover.Portal` + `Popover.Content`（与 `DatePicker` / `Select` 一致），`align="start"`、`sideOffset={6}`，类名含 `z-50 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-surface p-3 text-fg shadow-lg outline-none`（288px 封顶，320px 窄屏左右各留 16px 不横向溢出）。
  - 顶部标题渲染 `({ ...DEFAULT_LABELS, ...labels }).title(items.length)`（默认 `n > 1` 为「引用来源（N）」、单来源为「引用来源」）。
  - 来源列表 `<ul className="m-0 list-none space-y-1.5 p-0">` 每项渲染（字段口径与 `Sources.tsx` 对齐）：
    - `title`：`item.title?.trim() || domain || labels.untitled`
    - `domain`：`item.domain?.trim() || domainFromHref(href)`（`href` 为 `safeHref(item.url)` 结果）
    - 可选 `snippet`：`line-clamp-2` + `min-w-0 [overflow-wrap:anywhere]`（长 URL 不破版）
    - 可选 `author` / `publishedAt`：`text-[11px] text-fg-subtle` 弱化小字（超长可 `shrink-0`/`truncate` 配合 `min-w-0` 容器防溢出）
  - 链接安全：所有 `item.url` 经 `safeHref` 过滤；有合法 `href` 才渲染 `<a href={href}>`，仅 `isExternalHttp(href)`（`http(s)` 与 `//host`）加 `target="_blank" rel="noopener noreferrer"`，与 `Sources.tsx` 完全一致；无合法 `href`（含 `javascript:`、`data:`、空 url）渲染 `<div>`/`<span>` 纯文本不渲染 `<a>`；浮层内不出现嵌套链接或嵌套 button。
- **可访问性与键盘**：
  - 非模态 Popover（Radix 默认 `modal={false}`，不锁背景滚动、不 trap 焦点）；Esc 关闭并把焦点还给触发器，点击外部关闭；Tab 可进入浮层内来源链接。
  - 不额外加 `aria-live`。
- **复用去重 `sourceMeta.ts`**：
  - 新建内部共享模块 `src/components/ui/sourceMeta.ts`，把 `Sources.tsx` 私有的 `domainFromHref` 与 `isExternalHttp` 原样迁入并导出（不进 `src/index.ts` barrel，同 `select-search.tsx` 内部模块模式）。
  - `Sources.tsx` 改为从 `./sourceMeta` 导入这两个函数，公开 props、DOM 结构与既有 `Sources.test.tsx` 全部保持不变。

### 二、`Markdown` 可选 `citations` 自动替换 `[n]`（已选定 Q2B）

- **`MarkdownProps` 新增可选 prop**（其余 `content` / `streaming` / `className` 不变，`memo` 保留）：
  ```ts
  /** 可选引用来源表：传入非空数组后，正文里的 [n]（1 基）渲染为 citations[n - 1] 的 InlineCitation；代码、链接内及无效序号保持原文 */
  citations?: readonly SourceItem[]
  ```
  类型用 `import type { SourceItem } from './Sources'`；不传或空数组时 `Markdown` 的 `rehypePlugins` 仍为 `[rehypeHighlight]`、不传自定义 `components`，DOM 输出与现状一致，`Markdown.test.tsx` 现有 `rehype-highlight` 计数 mock 与 `memo` 测试原样通过。

- **新增纯函数模块 `src/utils/markdownCitations.ts` + 同目录 `markdownCitations.test.ts`**（内部模块，不从 `src/index.ts` 导出）：
  - 导出 `rehypeInlineCitations(citationCount: number)`（返回 rehype transformer `(tree) => HastNode`），**零第三方 import**：在模块内声明最小结构类型（如 `interface HastNode { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: HastNode[] }`），不新增 `unist-util-visit` / `@types/hast` 依赖，不访问 DOM/window/随机数。
  - 纯函数递归遍历：不修改传入 AST 对象引用，仅对发生替换的父节点返回新 `children` 数组（未改动子树可复用引用）。
  - 跳过子树：节点 `tagName` 为 `code`、`pre`、`a` 时不进入其 `children`（代码块、行内代码、链接文本里的 `[1]` 不转换，杜绝 `<a>` 内嵌交互 `<button>`）。
  - 匹配规则：仅在 `type === 'text'` 且 `typeof value === 'string'` 的节点中用 `/\[(\d+)\]/g` 匹配；对捕获数字串 `digits` 与 `n = Number(digits)`，**当且仅当** `Number.isSafeInteger(n) && n >= 1 && n <= citationCount && String(n) === digits` 时替换（因此 `[0]`、`[01]` 前导零、超范围 `[99]`、`[1` 半截、`[a]` 均原样保留为普通文本）。替换出的节点为：
    `{ type: 'element', tagName: 'sup', properties: { 'data-citation-index': String(n - 1) }, children: [{ type: 'text', value: match }] }`
    前后相邻普通文本合并/保留为 `text` 节点，非匹配文本逐字不变。
  - `markdownCitations.test.ts` 直接以构造 hast 树单测覆盖：多匹配、同一文本多锚点、1 基到 `data-citation-index` 0 基映射、`code`/`pre`/`a` 子树跳过、边界序号（0/前导零/超范围/超大数/半截/非数字）、输入树不被修改（deep freeze 或深度快照对比）。

- **`Markdown.tsx` 集成**：
  - 仅当 `citations && citations.length > 0` 时传 `rehypePlugins={[rehypeHighlight, rehypeInlineCitations(citations.length)]}` 与自定义 `components`；否则 `rehypePlugins` 保持 `[rehypeHighlight]`，`components` 不传（或 `undefined`）。
  - 自定义 `components.sup`：签名为 react-markdown 组件 props（含可选 `node`），先解构剥离 `node`（**绝不把 `node` spread 到 DOM**），从剩余 props 读取 `'data-citation-index'` 并转数字校验为合法整数 `0 <= idx < citations.length` 且 `citations[idx]` 为非空对象时，渲染 `<InlineCitation sources={[citations[idx]]} index={idx} />`（`index` 传 0 基序号，使触发器显示 `[idx + 1]` = `[n]`）；无 `data-citation-index` 或序号非法时回退 `<sup {...rest}>{children}</sup>`（`rest` 已剔除 `node`）。
  - Popover 浮层通过 Portal 挂到 body，即使触发器在普通段落中也不会把浮层 `<a>` 嵌进正文链接；`InlineCitation` 自管非受控 Popover 状态，无全局 store/context。

- **`Markdown.test.tsx` 追加集成测试**（不改动既有 mock 与用例）：
  - 不传 `citations` / 传 `[]` 时 `[1]` 保持纯文本、无新增 button；不传时既有 `memo` 计数测试仍通过。
  - 传 `citations` 后 `[1]`、`[2]` 渲染为对应触发按钮（文案 `[1]`、`[2]`），点击分别弹出 `citations[0]`、`citations[1]` 的来源标题。
  - `` `inline [1]` ``、fenced code block 内 `[1]`、markdown 链接文本 `[查看 [1]](https://example.com)` 内的 `[1]`、`[0]`、`[01]`、越界 `[9]`、`[1` 均不替换为 button。
  - 流式追加：先渲染 `content="结论[1"` 无按钮，rerender 为 `content="结论[1]"`（同 `citations` 引用）后出现对应触发按钮。

### 三、五件套与规范同步（无条件执行）

1. `src/index.ts`：`export { InlineCitation } from './components/ui/InlineCitation'` 及 `export type { InlineCitationProps, InlineCitationLabels }`；`SourceItem` 已导出，不重复导出；`markdownCitations` 与 `sourceMeta` 不做根入口导出。
2. `llms.txt`：在「聊天 UI」分组 `Sources` 附近新增 `[InlineCitation](src/components/ui/InlineCitation.tsx): ...` 条目（遵循现有 `[Name](src/...): 摘要` 格式，说明 props、受控/非受控、`SourceItem`/`safeHref` 复用及 `InlineCitationProps`/`InlineCitationLabels` 类型导出）；同步更新 `[Markdown](src/components/ui/Markdown.tsx)` 条目补充可选 `citations`（`[n]` → `citations[n-1]`，跳过代码与链接，不传行为不变）。`src/test/llms.test.ts` 反向锁通过。
3. `README.md`：组件清单表格 `Sources` 附近新增 `InlineCitation` 行，并更新 `Markdown` 行与「Agent 聊天组合示例」小节一句说明（提一句 `<Markdown citations={sources}>` 即可自动接管 `[n]`）。
4. `CHANGELOG.md`：在 `## Unreleased` 记录新增 `InlineCitation` 与 `Markdown` 可选 `citations`（非破坏新增）；不改 `package.json` 版本号、不打 tag、不 push。
5. 文档站：新建 `docs/src/examples/InlineCitationExample.tsx`（默认导出、自包含、引入 `@non/ui/markdown.css` 与 `highlight.js/styles/github-dark.css`，参照 `MarkdownExample.tsx`），在 `docs/src/components.ts` 「内容与聊天」分组 `sources` 附近登记 `page('inline-citation', 'InlineCitation', ...)`。示例覆盖：`<Markdown citations>` 自动 `[1]`/`[2]` 替换与流式半截 `[1` 演示、显式组合（多来源 `+N`、自定义 `label`）、`javascript:` 非法 URL 降级纯文本、长标题/长无空格 URL 窄容器。
6. `.nonllis/spec/agent-ui.md`：顶部 `applies-to` 补 `'src/components/ui/InlineCitation*'`、`'src/components/ui/sourceMeta*'`、`'src/utils/markdownCitations*'`（不写 `src/index.ts` 等过宽 glob）。

### 排除项（Non-goals）
- 不修改 `streamReducer.ts`、`groupChatParts.ts`、`ToolCall`、`Sources` 公开 props（`Sources` 仅内部抽共享 helper 且行为不变）。
- 不引入 HoverCard、`lucide-react`、`unist-util-visit`、`@types/hast` 等任何新依赖（不改 `package.json` / lockfile）。
- 不做「从模型自由文本自动语义匹配引用位置」：`citations` 仅做显式 `[n]` → `citations[n-1]` 序号映射。
- 不支持单条 `[n]` 绑定多个来源的额外语法糖（需要多来源合并展示时，调用方可显式用 `<InlineCitation sources={...} />`）。
- 不改版本号、不 push、不打 tag；不触碰既有未跟踪的 `.nonllis/.gitignore`、`.openidea/`、`AGENTS.md`；不处理 `12-25-file-upload` 历史指针状态。

## Planned Paths
- `src/components/ui/InlineCitation.tsx`
- `src/components/ui/InlineCitation.test.tsx`
- `src/components/ui/sourceMeta.ts`
- `src/components/ui/Sources.tsx`
- `src/components/ui/Markdown.tsx`
- `src/components/ui/Markdown.test.tsx`
- `src/utils/markdownCitations.ts`
- `src/utils/markdownCitations.test.ts`
- `docs/src/examples/InlineCitationExample.tsx`
- `docs/src/components.ts`
- `src/index.ts`
- `llms.txt`
- `README.md`
- `CHANGELOG.md`
- `.nonllis/spec/agent-ui.md`

## Acceptance Criteria
- [ ] `InlineCitation` 本体满足契约：空/全无效 `sources` 返回 null；`label` > `index` 序号 > 域名/标题的触发器文案优先级正确；多来源显示 `+N`；`open`/`defaultOpen`/`onOpenChange` 受控与非受控行为正确（`prop !== undefined` 判定）；`labels` 逐键覆盖不丢默认 `title` 函数；`url` 全部经 `safeHref` 过滤，`javascript:` 等非法 URL 不渲染 `<a>`，http(s)/`//host` 外链带 `target="_blank" rel="noopener noreferrer"`，mailto/相对路径不强开新窗。
- [ ] `Sources` 抽取 `sourceMeta.ts` 后无重复实现，既有 `Sources` 测试与 DOM 行为完全不变。
- [ ] `Markdown` 不传 `citations` 或传 `[]` 时输出不变且既有 `memo` 测试原样通过；`markdownCitations` 纯函数测试（含输入不可变）与 `Markdown` 集成测试（跳过代码/链接、边界序号、点击弹出对应来源、流式半截补全升级）全部通过。
- [ ] 单测覆盖 Esc 关闭归还焦点、外部点击关闭、受控 `onOpenChange`、长标题/长 URL 防溢出类等边界；窄跑新增/相关测试与 `src/test/llms.test.ts` 全绿。
- [ ] 五件套 + `agent-ui.md` `applies-to` 同步完整，`src/test/llms.test.ts` 反向锁通过；`package.json`、lockfile 零 diff。
- [ ] 在最后一次文件修改后以退出码 0 通过：`pnpm typecheck`、`pnpm test`、`pnpm -C docs build`。
- [ ] 浏览器实测 `#/components/inline-citation`：直达加载正常；鼠标点击与键盘 Enter/Space 打开气泡、Esc 关闭归还焦点、外部点击关闭；来源链接 `href`/`target`/`rel` 正确且非法链接无 `<a>`；`<Markdown citations>` 正文中代码块/链接内 `[1]` 未变成按钮；浅色与深色可读、无语义外颜色；320px 视口无横向溢出且长标题/长 URL 不破版。结果记录到任务 `research/verification.md`。
- [ ] 通过独立只读评审（normal 跨 `src/`、`docs/` 等顶层目录；若首轮评审发现问题，修复并全量复验后另开全新独立上下文复审），随后做 selective 本地提交（范围为 Planned Paths 加 nonllis 自身任务记录文件 `prd.md`/`task.json`/`research/verification.md`，提交正文含 `Task: 12-29-inline-citation` 归属行），不 push、不打 tag；既有未跟踪文件保持原样未暂存。

## Decisions
- 用户已拍板 **Q1A + Q2B**：组件采用单组件 `InlineCitation`（props 传 `sources`/`index`/`label` 等，与 `Sources`、`ToolCall` 等单组件风格一致），同时给 `Markdown` 增加非破坏可选 `citations` prop 自动接管 `[n]`，免去消费方手动切分正文字符串。
- 序号口径：`citations` 的 `[n]` 为面向正文的 **1 基序号**，映射到 `citations[n - 1]`；`InlineCitation` 的 `index` prop 保持 **0 基序号**（显示 `[index + 1]`），由 `Markdown` 传入 `n - 1` 衔接。`[0]`、`[01]` 等不规范写法不做隐式纠正，原样保留。
- 借鉴 assistant-ui 与 AI Elements 设计但贴合本包约束：复用 `SourceItem` 而不另起 `Source` 类型；用已安装的 `@radix-ui/react-popover`（点击/键盘打开，兼容触屏与鼠标）替代未安装的 HoverCard，也不使用纯文本提示语义的 Tooltip。
- 浮层采用非模态 Popover 而非 Tooltip：引用气泡含多条可点击来源链接与摘要，属于可交互浮层，需要键盘可达、Esc 归还焦点且不嵌套进 `<a>`。
- `markdownCitations.ts` 作为内部纯 rehype 工具不进根入口 barrel，用本地结构类型避免新增 `@types/hast` 或遍历库依赖；通过 `<sup data-citation-index>` 桥接 react-markdown `components` 渲染，无需 `rehype-raw` 或放开 HTML 注入。
- 版本策略：纯新增非破坏能力记录于 `## Unreleased`，本任务不发版、不改版本号。
