import { useState } from 'react'
import { Button } from '@non/ui'

export function CodeBlock({ code, language }: { code: string; language: string }) {
  const [feedback, setFeedback] = useState({ message: '', attempt: 0 })

  async function copy() {
    let message = '已复制'
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      message = '无法复制，请手动选择代码'
    }
    setFeedback((previous) => ({ message, attempt: previous.attempt + 1 }))
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex min-h-11 items-center justify-between gap-3 bg-surface px-4">
        <span className="font-mono text-xs text-fg-muted">{language}</span>
        <div className="flex items-center gap-2">
          <span role="status" className="text-xs text-fg-muted">
            <span key={feedback.attempt} className="motion-safe:animate-[copy-feedback_240ms_ease-out]">
              {feedback.message}
            </span>
          </span>
          <Button type="button" size="sm" variant="ghost" onClick={copy}>
            复制代码
          </Button>
        </div>
      </div>
      <pre className="m-0 max-h-[32rem] overflow-auto bg-code-bg px-4 py-4 text-xs leading-6 text-code-fg" tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  )
}
