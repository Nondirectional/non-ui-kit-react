import { useEffect, useRef, useState } from 'react'
import { AppDialog, Badge, Button } from '@non/ui'

export default function AppDialogExample() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('尚无提交记录')
  const triggerRef = useRef<HTMLButtonElement>(null)
  const hasOpenedRef = useRef(false)

  useEffect(() => {
    if (open) {
      hasOpenedRef.current = true
      return
    }
    if (!hasOpenedRef.current) return

    hasOpenedRef.current = false
    const frame = requestAnimationFrame(() => triggerRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  const openDialog = () => {
    setStatus('等待确认')
    setOpen(true)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) {
      setStatus('已关闭对话框，试饮计划未提交')
    }
  }

  const finish = (nextStatus: string) => {
    setOpen(false)
    setStatus(nextStatus)
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-fg">周末新品试饮</p>
            <Badge variant="accent">3 个名额</Badge>
          </div>
          <p className="mt-1 text-sm text-fg-muted">本周五 14:00 · 山岚咖啡梧桐店</p>
        </div>
        <Button ref={triggerRef} variant="primary" onClick={openDialog}>
          提交试饮计划
        </Button>
      </div>

      <div className="rounded-md border border-border bg-surface px-4 py-3">
        <p className="text-xs font-medium text-fg-muted">提交状态</p>
        <p className="mt-1 text-sm text-fg" role="status" aria-live="polite">
          {status}
        </p>
        <p className="mt-1 text-xs text-fg-subtle">对话框打开后，按 Esc 可退出。</p>
      </div>

      <AppDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="提交周末试饮计划"
        footer={
          <>
            <Button onClick={() => finish('已取消，试饮计划未提交')}>取消</Button>
            <Button
              variant="primary"
              onClick={() => finish('已提交：本周五 14:00，3 个试饮名额')}
            >
              确认提交
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-muted">
          提交后，我们会向 3 位会员发送试饮邀请，并在活动开始前 1 小时提醒。
        </p>
        <dl className="mt-4 grid gap-3 rounded-md border border-border bg-bg p-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-fg-muted">门店</dt>
            <dd className="mt-0.5 text-fg">梧桐店</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">时间</dt>
            <dd className="mt-0.5 text-fg">本周五 14:00</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">名额</dt>
            <dd className="mt-0.5 text-fg">3 位</dd>
          </div>
        </dl>
      </AppDialog>
    </div>
  )
}
