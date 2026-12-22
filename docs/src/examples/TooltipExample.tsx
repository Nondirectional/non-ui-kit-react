import { useState } from 'react'
import {
  Button,
  IconButton,
  IconClock,
  IconInfo,
  Tooltip,
  TooltipProvider,
} from '@non/ui'

export default function TooltipExample() {
  const [syncEnabled, setSyncEnabled] = useState(true)
  const [feedback, setFeedback] = useState(
    '切换同步开关或查看示例记录，结果会显示在这里。',
  )

  function handleToggle() {
    const nextEnabled = !syncEnabled
    setSyncEnabled(nextEnabled)
    setFeedback(
      nextEnabled
        ? '已恢复“桂花冷萃”的本地同步演示。'
        : '已暂停“桂花冷萃”的本地同步演示。',
    )
  }

  return (
    <TooltipProvider>
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-fg">咖啡菜单同步</p>
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                本地演示
              </span>
              <Tooltip
                label="试用菜价与库存的同步开关"
                side="top"
              >
                <IconButton
                  aria-label="查看菜单同步说明"
                  onClick={() =>
                    setFeedback('同步开关只更新当前示例的状态。')
                  }
                >
                  <IconInfo size={16} />
                </IconButton>
              </Tooltip>
            </div>
            <p className="mt-1 text-xs text-fg-muted">
              示例商品：桂花冷萃 · 菜价与库存状态
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Tooltip
              label={syncEnabled ? '暂停菜单与库存同步' : '恢复菜单与库存同步'}
              side="bottom"
            >
              <Button size="sm" onClick={handleToggle}>
                {syncEnabled ? '暂停同步' : '恢复同步'}
              </Button>
            </Tooltip>
            <Tooltip label="查看最近一次本地同步记录" side="left">
              <IconButton
                aria-label="查看最近同步记录"
                onClick={() =>
                  setFeedback('示例记录：今天 09:30，桂花冷萃菜价由 ¥30 更新为 ¥32。')
                }
              >
                <IconClock size={16} />
              </IconButton>
            </Tooltip>
          </div>
        </div>

        <div
          className="rounded-md border border-border bg-surface px-3 py-2.5"
          role="status"
          aria-live="polite"
        >
          <p className="text-xs font-medium text-fg-muted">
            当前演示状态：{syncEnabled ? '菜单同步已开启' : '菜单同步已暂停'}
          </p>
          <p className="mt-1 text-sm text-fg">{feedback}</p>
        </div>
      </div>
    </TooltipProvider>
  )
}
