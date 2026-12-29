import { useEffect, useRef, useState } from 'react'
import { Button, Switch, ToastProvider, useToast, type ToastPosition } from '@non/ui'

const positions = [
  ['top-left', '左上'],
  ['top-center', '顶部居中'],
  ['top-right', '右上'],
  ['bottom-left', '左下'],
  ['bottom-center', '底部居中'],
  ['bottom-right', '右下'],
] as const

function PositionPreview({
  position,
  onChange,
}: {
  position: ToastPosition
  onChange: (value: ToastPosition) => void
}) {
  const toast = useToast()
  return (
    <div role="group" aria-label="消息位置" className="mt-3 grid grid-cols-3 gap-2">
      {positions.map(([value, label]) => (
        <Button
          key={value}
          type="button"
          size="sm"
          aria-pressed={position === value}
          variant={position === value ? 'primary' : 'secondary'}
          onClick={() => {
            onChange(value)
            toast.info(label + ' · 位置预览', { duration: 6000 })
          }}
        >
          {label}
        </Button>
      ))}
    </div>
  )
}

function ToastDemo() {
  const toast = useToast()

  function publish(fail: boolean) {
    const task = new Promise<void>((resolve, reject) => {
      setTimeout(() => (fail ? reject(new Error('网络超时')) : resolve()), 1800)
    })
    // 业务代码仍可 await 原任务，这里只演示反馈。
    toast.promise(task, {
      loading: '正在发布菜单…',
      success: '菜单已同步到 12 家门店',
      error: '发布超时，请稍后重试',
    })
  }

  const pending = useRef<number[]>([])
  useEffect(() => {
    const timers = pending.current
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  function previewStack() {
    const timers = pending.current
    timers.forEach((timer) => window.clearTimeout(timer))
    timers.length = 0
    const stores = ['静安', '徐汇', '浦东', '虹口', '长宁']
    stores.forEach((name, index) => {
      const send = () => toast.success(name + '店已同步', { duration: 8000 })
      if (index === 0) send()
      else timers.push(window.setTimeout(send, index * 420))
    })
  }

  return (
    <div className="w-full divide-y divide-border rounded-xl border border-border bg-bg px-4">
      <div className="py-4">
        <p className="text-sm font-medium text-fg">消息类型</p>
        <p className="mt-1 text-xs text-fg-muted">
          默认显示 3.5 秒。点击消息或聚焦关闭按钮后按 Enter 可提前关闭。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => toast.success('门店价格已同步')}>
            成功提示
          </Button>
          <Button size="sm" onClick={() => toast.info('已收到新订单')}>
            信息提示
          </Button>
          <Button size="sm" onClick={() => toast.warning('燕麦奶库存低于安全线')}>
            警告提示
          </Button>
          <Button size="sm" onClick={() => toast.error('发布失败，请稍后重试')}>
            错误提示
          </Button>
        </div>
      </div>
      <div className="py-4">
        <p className="text-sm font-medium text-fg">批量同步与撤销</p>
        <p className="mt-1 text-xs text-fg-muted">悬停、聚焦卡片或点击数量按钮可展开消息并暂停计时。</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="primary" onClick={previewStack}>
            连续发送 5 条
          </Button>
          <Button
            size="sm"
            onClick={() =>
              toast.info('已移除季节菜单', {
                description: '菜单将在回收站保留 30 天。',
                duration: 8000,
                action: { label: '撤销', onClick: () => toast.success('菜单已恢复') },
              })
            }
          >
            移除菜单
          </Button>
        </div>
      </div>
      <div className="py-4">
        <p className="text-sm font-medium text-fg">异步发布</p>
        <p className="mt-1 text-xs text-fg-muted">模拟一次请求，完成后在同一张卡片上显示结果。</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => publish(false)}>
            模拟成功
          </Button>
          <Button size="sm" onClick={() => publish(true)}>
            模拟失败
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function ToastProviderExample() {
  const [position, setPosition] = useState<ToastPosition>('top-center')
  const [swipe, setSwipe] = useState(true)
  return (
    <ToastProvider position={position} swipeToDismiss={swipe}>
      <div className="w-full">
        <div className="mb-3 w-full rounded-xl border border-border bg-bg p-4">
          <div className="flex items-center justify-between gap-2 text-sm text-fg">
            <span className="font-medium">消息位置</span>
            <label className="flex items-center gap-2 text-xs">
              滑动关闭
              <Switch aria-label="滑动关闭" checked={swipe} onCheckedChange={setSwipe} />
            </label>
          </div>
          <p className="mt-1 text-xs text-fg-muted">
            {swipe ? '选择位置预览，向左或向右拖动消息即可关闭。' : '选择位置预览，点击消息即可关闭。'}
          </p>
          <PositionPreview position={position} onChange={setPosition} />
        </div>
        <ToastDemo />
      </div>
    </ToastProvider>
  )
}
