import { useState } from 'react'
import { ApprovalCard, type ApprovalStatus } from '@non/ui'

export default function ApprovalCardExample() {
  const [status, setStatus] = useState<ApprovalStatus>('approval-requested')
  const [note, setNote] = useState('')

  const reset = () => setStatus('approval-requested')

  return (
    <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
      <div className="min-w-0 space-y-2 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">交互审批（点击按钮后焦点回到回执）</p>
        <ApprovalCard
          status={status}
          title="删除临时缓存文件"
          description="该操作会移除 /tmp 下的过期缓存，目录内文件不可恢复。"
          command="rm -rf /tmp/old-cache.log"
          details={<span className="text-fg-subtle">影响 1 个文件 · 约 24 MB</span>}
          onApprove={() => setStatus('running')}
          onAlwaysApprove={() => setStatus('done')}
          onDeny={() => setStatus('denied')}
          labels={{ approve: '允许本次', alwaysApprove: '总是允许' }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            重新发起审批
          </button>
          {status === 'running' && (
            <>
              <button
                type="button"
                onClick={() => setStatus('done')}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                模拟执行完成
              </button>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()} // 不把焦点从输入框移走
                onClick={() => setStatus('done')}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                外部推送完成（不抢焦点）
              </button>
            </>
          )}
        </div>
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="先聚焦这里，再点「外部推送完成」，焦点仍留在此输入框"
          aria-label="备注输入"
          className="w-full rounded-md border border-border bg-surface px-2 py-1 text-xs text-fg placeholder:text-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        />
      </div>

      <div className="min-w-0 space-y-2 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">回执态（按钮整组替换为回执文案）</p>
        <ApprovalCard status="running" title="写入配置文件" command="apply config/staging.yml" />
        <ApprovalCard status="done" title="同步门店库存" command="sync --store SH-042" />
        <ApprovalCard status="denied" title="发送外部通知" command="notify --channel ops" />
      </div>
    </div>
  )
}
