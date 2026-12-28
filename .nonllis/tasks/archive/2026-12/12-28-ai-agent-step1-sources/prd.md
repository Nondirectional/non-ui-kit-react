# AI Agent 组件迭代 Step 1：Sources 与 safeHref

## Goal
新增引用来源组件 `Sources` 与 URL 白名单纯函数 `safeHref`，为 RAG/搜索类回答提供可折叠、安全的来源列表；同步完成五件套与文档示例，不依赖流式状态机，不引入新运行时依赖。

## Requirements
- **新建 `src/utils/url.ts` + `src/utils/url.test.ts`**：
  - `export function safeHref(url: string | undefined | null): string | undefined`，仅放行 `http:` / `https:` / `mailto:` 与站内相对路径（以 `/`、`#`、`?`、`./`、`../` 开头），其余（含 `javascript:`、`data:`、`vbscript:`）返回 `undefined`。
  - 先 `trim()` 再判协议，去除前导空白/控制字符绕过（如 `\njavascript:alert(1)`），协议大小写不敏感（`JaVaScRiPt:` 拦截）；拒绝含空白或控制字符的协议串；返回原串（trim 后）而非重新编码。
  - 相对路径允许 `//host` 网络路径引用（继承页面 http/https，不产生脚本执行），结果在测试中明确记录。
  - 单测覆盖：`https://...`、`http://...`、`mailto:`、`/docs/1`、`#cite-2`、`?q=1`、`./a`、`../b`、`//host/path`、`javascript:alert(1)`、`JaVaScRiPt:alert(1)`、前导空白/换行、`data:text/html,...`、`vbscript:`、空串、`undefined`、`null`。

- **新建 `src/components/ui/Sources.tsx` + `src/components/ui/Sources.test.tsx`**：
  - 导出契约：
    ```ts
    export interface SourceItem {
      title: string
      url?: string
      domain?: string
      snippet?: string
      author?: string
      publishedAt?: string
    }
    export interface SourcesLabels {
      trigger: (count: number) => string // 默认 (n) => `参考来源（${n}）`
    }
    export interface SourcesProps {
      sources: readonly SourceItem[]
      open?: boolean
      defaultOpen?: boolean // 默认 false
      onOpenChange?: (open: boolean) => void
      labels?: Partial<SourcesLabels>
      className?: string
    }
    ```
  - `sources.length === 0` 返回 `null`。
  - 外壳复用 `Disclosure`（`variant="plain"`），受控判断 `open !== undefined`，折叠标题显示 `DEFAULT_LABELS.trigger(sources.length)`，支持 `labels.trigger` 全覆盖。
  - 条目渲染 `title` + `domain`（未传 `domain` 且 `safeHref` 为合法 `http(s)` URL 时从 `new URL(href).hostname` 提取并去掉 `www.`）+ 可选 `snippet`（`line-clamp-2`）+ 可选 `author` / `publishedAt`；窄屏 `min-w-0` + `truncate` 防横向溢出。
  - 有合法 `url` → `<a href={safe} target="_blank" rel="noopener noreferrer">`；`safeHref` 返回 `undefined` → 降级渲染纯文本 `<span>`，**不渲染 `<a>`**；非 `http(s)` 的合法 `mailto:`/相对路径链接是否 `target="_blank"` 由实现统一（默认仅 `http(s)` 外链新窗口，其余站内/normal 导航）。
  - 颜色只用语义 token，Tailwind 类名字面量，不新增图标（复用 `src/icons.tsx` 已有 `IconBook` 或纯文本标记，装饰图标 `aria-hidden`），不引 `tailwind-merge`。
  - 测试覆盖：空列表、受控 `open` 与非受控 `defaultOpen` 切换、`onOpenChange` 回调、`labels.trigger` 覆盖、合法 URL 渲染 `<a>` 与安全属性、非法 URL 降级无 `<a>`、domain 自动提取与 `www.` 去除、长标题/长 URL 窄屏布局类存在。

- **五件套同步**：
  1. `src/index.ts`：导出 `safeHref` 与 `Sources`、`export type { SourceItem, SourcesLabels, SourcesProps }`。
  2. `llms.txt`：在「聊天 UI」分组加 `[Sources](src/components/ui/Sources.tsx)` 条目，在「工具函数」分组加 `[safeHref](src/utils/url.ts)` 条目。
  3. `README.md`：「组件清单」表格加 `Sources` 与 `safeHref` 行。
  4. `CHANGELOG.md`：`## Unreleased` 追加新增 `Sources` / `safeHref` 条目（含默认值、URL 白名单策略、兼容承诺：纯新增）。
  5. `docs/src/examples/SourcesExample.tsx`（默认导出、自包含、真实业务感的 RAG 回答来源数据，含合法/非法 URL 演示）+ `docs/src/components.ts`「内容与聊天」分组登记 `page('sources', 'Sources', ...)`。
  6. `.nonllis/spec/agent-ui.md`：把 `src/components/ui/Sources*`、`src/utils/url*` 补进 `applies-to`。

- **规范和纪律**：改前读 `.nonllis/spec/index.md` 与 `.nonllis/spec/agent-ui.md`；按 `Delegation: on` 完成独立只读评审；提交仅含本任务路径（绝不包含工作区既有的 `ToastProvider*` 修改与 untracked 文件）。

## Acceptance Criteria
- [ ] `safeHref` 行为与单测边界全部满足，`pnpm exec vitest run src/utils/url.test.ts src/components/ui/Sources.test.tsx src/test/llms.test.ts` 全绿。
- [ ] `Sources` 受控/非受控、文案覆盖、URL 安全降级与窄屏布局均满足，`pnpm typecheck`、`pnpm test`、`pnpm -C docs build` 全绿。
- [ ] 五件套 6 项全部同步，`src/test/llms.test.ts` 反向锁通过；`docs` 页面 `#/components/sources` 直达、交互、复制源码、320px 窄屏、浅色/深色主题可用。
- [ ] 独立只读评审通过并经 selective commit 仅提交本任务文件，不 push、不打 tag。

## Non-goals
- 不做 `InlineCitation` 行内引用气泡（后续 Step 复用 `SourceItem` / `safeHref` 再实现）。
- 不引入 `zod` 或任何新运行时依赖；不做模型输出 JSON 的 schema 校验（渲染层字段兜底即可）。
- 不改 `src/chat/streamReducer.ts`、不碰既有组件与既有工作区改动。
