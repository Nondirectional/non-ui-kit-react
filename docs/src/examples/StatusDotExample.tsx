import {
  StatusDot,
  Tooltip,
  TooltipProvider,
  type StatusDotState,
} from '@non/ui'

const SERVICES: Array<{
  name: string
  state: StatusDotState
  status: string
  label: string
}> = [
  { name: 'API 网关', state: 'on', status: '正常', label: 'API 网关可连通' },
  { name: '库存同步', state: 'off', status: '已停止', label: '库存同步不可连通' },
  { name: '对象存储', state: 'unknown', status: '待检测', label: '对象存储状态尚未探测' },
]

export default function StatusDotExample() {
  return (
    <TooltipProvider>
      <div className="w-full">
        <div className="rounded-md border border-border bg-bg">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <p className="text-sm font-medium text-fg">服务连通性</p>
            <p className="text-xs text-fg-muted">悬停或聚焦状态可查看完整说明</p>
          </div>
          <ul>
            {SERVICES.map((service) => (
              <li
                key={service.name}
                className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 first:border-t-0"
              >
                <span className="text-sm text-fg">{service.name}</span>
                <Tooltip label={service.label}>
                  <span
                    tabIndex={0}
                    className="inline-flex items-center gap-1.5 rounded-sm text-xs text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft"
                  >
                    <StatusDot state={service.state} label={service.label} />
                    {service.status}
                  </span>
                </Tooltip>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </TooltipProvider>
  )
}
