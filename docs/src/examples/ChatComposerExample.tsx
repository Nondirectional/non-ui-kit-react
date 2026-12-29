import { useState } from 'react'
import {
  Badge,
  ChatComposer,
  IconFileText,
  IconPlus,
  IconX,
} from '@non/ui'

interface AttachmentOption {
  id: string
  name: string
}

interface LastSubmission {
  text: string
  attachmentNames: string[]
}

const ATTACHMENT_OPTIONS: AttachmentOption[] = [
  { id: 'stock', name: '库存明细.xlsx' },
  { id: 'sales', name: '门店销量.csv' },
]

export default function ChatComposerExample() {
  const [draft, setDraft] = useState('请根据附件汇总本周缺货商品，并给出补货优先级。')
  const [attachments, setAttachments] = useState<AttachmentOption[]>([ATTACHMENT_OPTIONS[0]])
  const [busy, setBusy] = useState(false)
  const [lastSubmission, setLastSubmission] = useState<LastSubmission | null>(null)
  const [status, setStatus] = useState('填写消息或添加示例附件。')

  const hasAvailableAttachments = ATTACHMENT_OPTIONS.some(
    (option) => !attachments.some((attachment) => attachment.id === option.id),
  )
  const contextUsage = Math.min(99, 12 + Math.round(draft.length * 0.8))

  function addAttachment() {
    setAttachments((current) => {
      const next = ATTACHMENT_OPTIONS.find(
        (option) => !current.some((attachment) => attachment.id === option.id),
      )
      return next ? [...current, next] : current
    })
  }

  function removeAttachment(id: string) {
    setAttachments((current) => current.filter((attachment) => attachment.id !== id))
  }

  function handleSubmit(text: string) {
    if (busy) {
      setStatus('正在生成回复，已忽略本次发送；请先停止。')
      return
    }

    setLastSubmission({
      text,
      attachmentNames: attachments.map((attachment) => attachment.name),
    })
    setDraft('')
    setBusy(true)
    setStatus(
      attachments.length > 0
        ? `已提交并附带 ${attachments.length} 个附件，正在生成回复…`
        : '已提交，正在生成回复…',
    )
  }

  function handleStop() {
    if (!busy) return
    setBusy(false)
    setStatus('已停止生成，可以继续编辑后重新发送。')
  }

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-fg">库存助手</p>
        <Badge variant={busy ? 'warning' : 'neutral'} dot>
          {busy ? '生成中' : '可发送'}
        </Badge>
      </div>

      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        onSubmit={handleSubmit}
        hasAttachments={attachments.length > 0}
        busy={busy}
        onStop={handleStop}
        minRows={2}
        maxRows={4}
        placeholder="描述你希望整理的内容"
        textareaProps={{ 'aria-label': '给库存助手的消息' }}
        hint="有附件时可留空正文。Enter 发送，Shift + Enter 换行。生成中会忽略发送。"
        accessory={
          <span
            role="meter"
            aria-label="示例上下文用量"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={contextUsage}
            title={`示例上下文用量 ${contextUsage}%`}
            className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-bg text-[10px] font-medium text-fg-muted"
          >
            {contextUsage}%
          </span>
        }
        attachments={
          <>
            {attachments.map((attachment) => (
              <span
                key={attachment.id}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-bg py-0.5 pr-1 pl-2 text-xs text-fg-muted"
              >
                <IconFileText size={12} className="shrink-0" />
                <span className="min-w-0 truncate">{attachment.name}</span>
                <button
                  type="button"
                  aria-label={`移除附件 ${attachment.name}`}
                  onClick={() => removeAttachment(attachment.id)}
                  className="shrink-0 rounded-full p-0.5 text-fg-subtle transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <IconX size={12} />
                </button>
              </span>
            ))}
            {hasAvailableAttachments && (
              <button
                type="button"
                onClick={addAttachment}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-border-strong px-2 py-0.5 text-xs text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <IconPlus size={12} />
                添加示例附件
              </button>
            )}
          </>
        }
      />

      <div
        className="rounded-md border border-border bg-bg px-3 py-2.5"
        role="status"
        aria-live="polite"
      >
        <p className="text-xs text-fg-muted">{status}</p>
        {lastSubmission && (
          <p className="mt-1 wrap-anywhere text-xs text-fg">
            最近提交：{lastSubmission.text || '仅附件'}
            {lastSubmission.attachmentNames.length > 0 && (
              <span className="text-fg-muted">
                {' '}
                · {lastSubmission.attachmentNames.join('、')}
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  )
}
