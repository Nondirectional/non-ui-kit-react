import { useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@non/ui'

export default function CardExample() {
  const [resolved, setResolved] = useState(false)

  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-0.5">
            <CardTitle>今日订单</CardTitle>
            <CardDescription>截至 14:30</CardDescription>
          </div>
          <span className="shrink-0 text-xs text-fg-muted">实时</span>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold tabular-nums text-fg">128</p>
          <p className="mt-1 text-xs text-fg-muted">较昨日同期增长 12%</p>
        </CardContent>
        <CardFooter>
          <span className="text-xs text-fg-subtle">最近更新于 2 分钟前</span>
        </CardFooter>
      </Card>

      <Card variant="highlight">
        <CardHeader>
          <div className="flex flex-col gap-0.5">
            <CardTitle>库存提醒</CardTitle>
            <CardDescription>2 项原料低于安全库存</CardDescription>
          </div>
          <span className="shrink-0 text-xs font-medium text-accent">
            {resolved ? '已处理' : '待补货'}
          </span>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1.5 text-sm text-fg">
            <li className="flex items-center justify-between gap-2">
              <span>燕麦奶</span>
              <span className="font-mono text-xs text-fg-muted">余 2 盒</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span>冷萃液</span>
              <span className="font-mono text-xs text-fg-muted">余 1 瓶</span>
            </li>
          </ul>
        </CardContent>
        <CardFooter className="flex-wrap">
          <Button
            type="button"
            size="sm"
            variant={resolved ? 'secondary' : 'primary'}
            onClick={() => setResolved((current) => !current)}
          >
            {resolved ? '恢复提醒' : '标记已处理'}
          </Button>
          <span className="text-xs text-fg-muted" role="status" aria-live="polite">
            {resolved ? '已加入今日补货单' : '建议 16:00 前补货'}
          </span>
        </CardFooter>
      </Card>
    </div>
  )
}
