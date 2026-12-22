import { useState } from 'react'
import { Badge, Button } from '@non/ui'

export default function ButtonExample() {
  const [feedback, setFeedback] = useState('选择任意操作，结果会显示在这里。')

  return (
    <div className="w-full space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-medium text-fg-muted">常用变体</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            onClick={() => setFeedback('已生成今日备货单：24 项商品')}
          >
            生成备货单
          </Button>
          <Button variant="secondary" onClick={() => setFeedback('草稿已保存')}>
            保存草稿
          </Button>
          <Button variant="ghost" onClick={() => setFeedback('已打开备货明细')}>
            查看明细
          </Button>
          <Button variant="danger-text" onClick={() => setFeedback('已移除选中的备货行')}>
            移除行项
          </Button>
          <Button
            variant="danger-solid"
            onClick={() => setFeedback('当前批次已标记为作废')}
          >
            作废批次
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-fg-muted">尺寸与状态</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setFeedback('已切换为紧凑操作')}>
            小号次要
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setFeedback('已确认小号主操作')}
          >
            小号主要
          </Button>
          <Button loading>同步库存</Button>
          <Button disabled>盘点已锁定</Button>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-bg px-3 py-2.5"
        role="status"
        aria-live="polite"
      >
        <Badge variant="accent">操作反馈</Badge>
        <span className="text-sm text-fg-muted">{feedback}</span>
      </div>
    </div>
  )
}
