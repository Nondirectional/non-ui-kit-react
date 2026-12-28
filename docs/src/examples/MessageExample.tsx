import { Message } from '@non/ui'

export default function MessageExample() {
  return (
    <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
      <div className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">system 与 user</p>
        <div className="mt-3 space-y-3">
          <Message from="system">会话已开始，回答内容由 AI 生成，请核对关键数据。</Message>
          <Message from="user" header="我 · 14:20">
            帮我查一下 SH-042 门店本周的库存缺口。
          </Message>
        </div>
      </div>

      <div className="min-w-0 rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">assistant（通栏，可放表格与代码块）</p>
        <div className="mt-3">
          <Message
            from="assistant"
            header={<span>库存助手 · 14:20</span>}
            actions={
              <>
                <button type="button" className="underline hover:text-fg">
                  复制
                </button>
                <button type="button" className="underline hover:text-fg">
                  重新生成
                </button>
              </>
            }
          >
            <p>SH-042 门店本周共有 3 个 SKU 低于安全库存：</p>
            <pre className="mt-2 overflow-auto rounded-md border border-border bg-surface-hover p-2 font-mono text-xs">
              {'SKU-1042  缺口 12 件\nSKU-2088  缺口 5 件\nSKU-3310  缺口 8 件'}
            </pre>
          </Message>
        </div>
      </div>
    </div>
  )
}
