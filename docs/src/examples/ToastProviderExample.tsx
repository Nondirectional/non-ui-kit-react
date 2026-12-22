import { Button, ToastProvider, useToast } from '@non/ui'

function ToastDemo() {
  const toast = useToast()

  return (
    <div className="w-full">
      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-sm font-medium text-fg">发布操作反馈</p>
        <p className="mt-1 text-xs text-fg-muted">
          点击触发四类提示；提示显示在页面顶部，3.5 秒后自动消失，点击条目可提前关闭。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => toast.success('门店价格已同步')}>
            成功提示
          </Button>
          <Button size="sm" onClick={() => toast.info('正在同步 12 家门店')}>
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
    </div>
  )
}

export default function ToastProviderExample() {
  return (
    <ToastProvider>
      <ToastDemo />
    </ToastProvider>
  )
}
