import { Badge } from '@non/ui'

export default function BadgeExample() {
  return (
    <div className="w-full space-y-3">
      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">状态示例</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge>待确认</Badge>
          <Badge variant="accent" dot>
            制作中
          </Badge>
          <Badge variant="success" dot>
            已完成
          </Badge>
          <Badge variant="warning" dot>
            库存偏低
          </Badge>
          <Badge variant="danger" dot>
            支付失败
          </Badge>
        </div>
      </div>
      <p className="text-xs text-fg-muted">
        variant 控制语义色，dot 为状态增加前置圆点，具体含义仍由文字表达。
      </p>
    </div>
  )
}
