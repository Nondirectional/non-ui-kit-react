import type { ComponentType } from 'react'
import { CodeBlock } from './CodeBlock'

export function ComponentExample({ Demo, source }: { Demo: ComponentType; source: string }) {
  return (
    <>
      <section className="mt-8" aria-labelledby="preview-heading">
        <h2 id="preview-heading" className="mb-3 text-lg font-semibold">交互预览</h2>
        <div className="docs-preview">
          <Demo />
        </div>
      </section>

      <section className="mt-8" aria-labelledby="source-heading">
        <h2 id="source-heading" className="mb-3 text-lg font-semibold">示例代码</h2>
        <CodeBlock language="TSX" code={source} />
      </section>
    </>
  )
}

export function ExampleUnavailable() {
  return (
    <p role="alert" className="mt-8 text-sm text-fg-muted">
      示例加载失败。<button className="docs-text-link" type="button" onClick={() => window.location.reload()}>
        刷新页面
      </button>
    </p>
  )
}
