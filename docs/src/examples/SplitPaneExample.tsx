import { useState } from 'react'
import { SplitPane } from '@non/ui'

export default function SplitPaneExample() {
  const [ratio, setRatio] = useState(0.5)

  return (
    <div className="w-full space-y-3">
      <div className="overflow-hidden rounded-md border border-border bg-bg">
        <SplitPane
          className="min-h-24"
          ratio={ratio}
          onRatioChange={setRatio}
          separatorLabel="调整大纲与正文宽度"
          leftClassName="p-2"
          rightClassName="p-2"
          left={
            <div className="space-y-1.5">
              <p className="truncate text-xs font-medium text-fg">大纲</p>
              <p className="truncate text-xs text-fg-muted">门店</p>
              <p className="truncate text-xs text-fg-muted">菜单</p>
            </div>
          }
          right={
            <div className="space-y-1.5">
              <p className="truncate text-xs font-medium text-fg">正文</p>
              <p className="text-xs leading-5 text-fg-muted">选择条目查看内容</p>
            </div>
          }
        />
      </div>

      <p className="text-xs text-fg-muted">
        左栏 {Math.round(ratio * 100)}% · 可拖动分隔条或聚焦后使用方向键调整
      </p>
    </div>
  )
}
