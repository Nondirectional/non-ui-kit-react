import { InlineCode } from '@non/ui'

export default function InlineCodeExample() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">接口占位符</p>
        <p className="mt-2 text-sm leading-6 text-fg">
          将 <InlineCode>{'{{store_id}}'}</InlineCode> 替换为门店编号，例如{' '}
          <InlineCode>SH-042</InlineCode>。
        </p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">常用命令</p>
        <p className="mt-2 text-sm leading-6 text-fg">
          修改库存配置后运行 <InlineCode>pnpm build</InlineCode>，再刷新门店看板。
        </p>
      </div>
    </div>
  )
}
