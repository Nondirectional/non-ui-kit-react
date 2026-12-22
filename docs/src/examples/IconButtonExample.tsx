import { useState } from 'react'
import {
  IconButton,
  IconCheck,
  IconSparkle,
  IconX,
  TooltipProvider,
} from '@non/ui'

export default function IconButtonExample() {
  const [recommended, setRecommended] = useState(false)
  const [feedback, setFeedback] = useState('悬停或聚焦图标可查看提示，点击可触发操作。')

  function handleToggleRecommendation() {
    const nextRecommended = !recommended
    setRecommended(nextRecommended)
    setFeedback(
      nextRecommended
        ? '已将“桂花冷萃”设为今日推荐'
        : '已取消“桂花冷萃”的今日推荐',
    )
  }

  return (
    <TooltipProvider>
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg p-4">
          <div className="min-w-0">
            <p className="font-medium text-fg">桂花冷萃</p>
            <p className="mt-1 text-xs text-fg-muted">冷萃系列 · 售价 ¥32</p>
          </div>

          <div className="flex items-center gap-1.5">
            <IconButton
              variant={recommended ? 'active' : 'ghost'}
              aria-label="今日推荐"
              aria-pressed={recommended}
              tooltip={recommended ? '取消推荐' : '设为推荐'}
              onClick={handleToggleRecommendation}
            >
              <IconSparkle size={16} />
            </IconButton>
            <IconButton
              size="sm"
              aria-label="保存菜单排序"
              tooltip="保存菜单排序"
              onClick={() => setFeedback('菜单排序已保存')}
            >
              <IconCheck size={15} />
            </IconButton>
            <IconButton
              variant="danger"
              aria-label="移除桂花冷萃"
              tooltip="移除菜单项"
              onClick={() => setFeedback('已移除菜单项“桂花冷萃”')}
            >
              <IconX size={16} />
            </IconButton>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface px-3 py-2.5"
          role="status"
          aria-live="polite"
        >
          <span className="text-xs font-medium text-fg-muted">操作反馈</span>
          <span className="text-sm text-fg">{feedback}</span>
        </div>
      </div>
    </TooltipProvider>
  )
}
