import { useState } from 'react'
import { Button, InlineCitation, Markdown, type SourceItem } from '@non/ui'
import '@non/ui/markdown.css'
import 'highlight.js/styles/github-dark.css'

const SOURCES: SourceItem[] = [
  {
    title: '语义令牌与配色预设规范',
    url: 'https://www.example.com/docs/design/tokens',
    snippet: '组件颜色一律使用 bg-surface、text-fg、bg-accent-soft 等语义 token，明暗差异由 .dark 下的变量切换承担，不写 dark: 分支。',
    author: '设计系统组',
    publishedAt: '2026-12-10',
  },
  {
    title: '受控展开态与 onOpenChange 约定',
    url: '/docs/components/controlled-open',
    snippet: '受控以 prop !== undefined 判定，非受控初始值走 defaultOpen，组件不另引 controllable-state 依赖。',
  },
]

const SAFETY_SOURCES: SourceItem[] = [
  {
    title: '正常 HTTPS 外链（新窗口安全打开）',
    url: 'https://www.example.com/release-notes',
    snippet: 'target="_blank" 同时带 rel="noopener noreferrer"。',
  },
  {
    title: '站内相对路径（当前页导航）',
    url: '/docs/internal-guide',
  },
  {
    title: '模型生成的 javascript: 链接（降级纯文本）',
    url: 'javascript:alert(1)',
    snippet: '被 safeHref 拦截后不渲染 <a>，点击不会执行脚本。',
  },
  {
    title: 'data: 协议链接（同样降级纯文本）',
    url: 'data:text/html,<script>alert(1)</script>',
  },
]

const LONG_SOURCES: SourceItem[] = [
  {
    title: '超长来源标题：AI Agent 检索增强生成链路中的引用溯源、去重、排序与安全降级策略完整设计白皮书（第 12 版修订稿）',
    url: 'https://research.example.com/papers/very-long-slug-without-breakpoints-0123456789abcdef0123456789abcdef0123456789abcdef',
    snippet: `摘要包含一段无空格长标识符：https://research.example.com/files/${'abcdef0123456789'.repeat(12)}`,
    author: '检索质量与可信生成联合课题组',
    publishedAt: '2026-12-20',
  },
]

const AUTO_CONTENT = [
  '本轮组件库已统一使用语义令牌[1]，并把受控与非受控状态边界收敛到同一份契约[2]。',
  '',
  '> 行内代码 `const raw = "[1]"`、代码块与链接 [查看文档 [1]](https://example.com) 中的序号保持原文；无效序号 [0]、[9] 也不替换。',
  '',
  '```ts',
  'const literal = "代码块里的 [1] 不替换"',
  '```',
].join('\n')

const STREAM_FULL = '模型流式输出补充说明：这条结论来自设计规范[1]，而半截标记补全右括号后才会升级成引用气泡。'
const STREAM_PARTIAL = '模型流式输出补充说明：这条结论来自设计规范[1'

export default function InlineCitationExample() {
  const [partial, setPartial] = useState(false)
  const [controlledOpen, setControlledOpen] = useState(false)

  return (
    <div className="grid w-full min-w-0 gap-4 lg:grid-cols-2">
      <section className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">正文自动锚点（Markdown citations）</p>
        <p className="mt-1 mb-3 text-xs text-fg-subtle">
          传 citations 后正文 [1]、[2] 自动变为 InlineCitation（1 基序号对应 citations[n - 1]）；点击气泡外区域或按 Esc 关闭。
        </p>
        <Markdown content={AUTO_CONTENT} citations={SOURCES} />
        <div className="mt-4 border-t border-border pt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-fg-muted">流式半截标记：</span>
            <Button size="sm" variant="secondary" onClick={() => setPartial((v) => !v)}>
              {partial ? '补全右括号 ]' : '模拟半截 [1'}
            </Button>
          </div>
          <Markdown
            content={partial ? STREAM_PARTIAL : STREAM_FULL}
            streaming={partial}
            citations={SOURCES}
          />
        </div>
      </section>

      <section className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">显式组合（序号、label、多来源 +N 与受控）</p>
        <p className="mt-1 mb-3 text-xs text-fg-subtle">
          不把正文交给 Markdown 时，可直接在 JSX 段落中穿插 InlineCitation；文案优先级 label &gt; index &gt; 域名/标题。
        </p>
        <p className="text-sm leading-7 text-fg">
          组件库的视觉一致性由设计令牌保证 <InlineCitation sources={SOURCES} index={0} />，复杂交互则遵循受控优先原则{' '}
          <InlineCitation sources={SOURCES} index={1} />。多来源合并展示会带 +N 后缀：
          <InlineCitation sources={[SOURCES[0], SOURCES[1], SAFETY_SOURCES[0]]} index={0} />，也可以自定义标签
          <InlineCitation sources={SOURCES} label="完整参考" /> 或不传序号直接显示域名
          <InlineCitation sources={SOURCES.slice(0, 1)} />。
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <Button size="sm" variant="secondary" onClick={() => setControlledOpen((v) => !v)}>
            {controlledOpen ? '外部按钮关闭' : '外部按钮打开'}
          </Button>
          <span className="text-xs text-fg">
            受控气泡 <InlineCitation sources={SOURCES} open={controlledOpen} onOpenChange={setControlledOpen} index={0} label="受控引用" />
          </span>
        </div>
      </section>

      <section className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">URL 白名单与非法链接降级</p>
        <p className="mt-1 mb-3 text-xs text-fg-subtle">
          点击右侧气泡查看：仅 http(s) 与 //host 新窗并带 noopener noreferrer，相对路径当前导航，javascript: / data: 不渲染 &lt;a&gt;。
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm text-fg">
          <span>安全来源清单：</span>
          <InlineCitation sources={SAFETY_SOURCES} label="安全示例" />
        </div>
      </section>

      <section className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">窄容器与超长文本防破版</p>
        <p className="mt-1 mb-3 text-xs text-fg-subtle">
          触发器限宽截断；浮层 w-72 上限 288px 且 max-w-[calc(100vw-2rem)]，长 URL 在 320px 视口内也不横向溢出。
        </p>
        <div className="w-52 max-w-full min-w-0 rounded-md border border-border p-2">
          <InlineCitation sources={LONG_SOURCES} index={0} />
        </div>
      </section>
    </div>
  )
}
