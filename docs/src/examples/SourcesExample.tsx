import { useState } from 'react'
import { Sources, type SourceItem } from '@non/ui'

const sources: SourceItem[] = [
  {
    title: '语义化颜色令牌与明暗主题约定',
    url: 'https://www.example.com/design-system/tokens',
    snippet: '组件禁止写死颜色字面量与 dark: 分支，明暗差异全部由 tokens.css 的语义变量承担。',
    author: '设计系统组',
    publishedAt: '2026-12-01',
  },
  {
    title: '受控组件与 onValueChange 设计说明',
    url: '/docs/controlled-components',
    domain: 'docs.internal',
    snippet: '受控态以 prop !== undefined 判定，默认值即旧行为，避免调用方状态与组件内部状态分叉。',
  },
  {
    title: '知识库条目：流式渲染片段说明',
    url: 'https://wiki.example.com/streaming/citations',
    snippet: '流式输出中尚未完整到达的链接会先按纯文本展示，避免半截 URL 触发跳转。',
  },
  {
    title: '未收录来源（URL 被拦截，降级为纯文本）',
    url: 'javascript:alert(1)',
    snippet: '模型生成的 javascript: 协议不会渲染成 <a>，点击无任何脚本执行风险。',
  },
]

export default function SourcesExample() {
  const [open, setOpen] = useState(true)

  return (
    <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
      <div className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">默认收起（点击展开）</p>
        <p className="mt-2 text-sm leading-6 text-fg">
          回答中引用的资料可按数量折叠，避免长来源列表挤占正文空间。
        </p>
        <div className="mt-3">
          <Sources sources={sources} />
        </div>
      </div>

      <div className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">受控展开 + 自定义文案</p>
        <p className="mt-2 text-sm leading-6 text-fg">
          调用方持有 open 状态时可自行控制展开，并覆盖默认简体中文标题。
        </p>
        <div className="mt-3">
          <Sources
            sources={sources.slice(0, 2)}
            open={open}
            onOpenChange={setOpen}
            labels={{ trigger: (count) => `Citations (${count})` }}
          />
        </div>
      </div>
    </div>
  )
}
