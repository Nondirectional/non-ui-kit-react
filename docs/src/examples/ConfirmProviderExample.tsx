import { useEffect, useRef, useState } from 'react'
import { Button, ConfirmProvider, useConfirm } from '@non/ui'

function ConfirmDemo() {
  const { confirm } = useConfirm()
  const [removed, setRemoved] = useState(false)
  const [result, setResult] = useState('尚未执行移除操作。')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const hasOpenedRef = useRef(false)

  useEffect(() => {
    if (confirmOpen) {
      hasOpenedRef.current = true
      return
    }
    if (!hasOpenedRef.current) return

    hasOpenedRef.current = false
    const frame = requestAnimationFrame(() => triggerRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [confirmOpen])

  async function handleRemove() {
    setConfirmOpen(true)
    const accepted = await confirm({
      title: '移除库存草稿？',
      description: '这份草稿包含 18 条未提交的商品记录，移除后将从列表中消失。',
      confirmText: '移除草稿',
      cancelText: '保留草稿',
      danger: true,
    })

    if (accepted) {
      setRemoved(true)
      setResult('已确认并移除库存草稿。')
    } else {
      setResult('已取消移除，库存草稿仍然保留。')
    }
    setConfirmOpen(false)
  }

  function handleRestore() {
    setRemoved(false)
    setResult('已恢复库存草稿。')
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg p-4">
        <div className="min-w-0">
          <p className="font-medium text-fg">
            {removed ? '库存草稿已移除' : '早班库存草稿'}
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            {removed
              ? '草稿已从列表中移除，可随时恢复。'
              : '18 条商品尚未提交，最近编辑于今天 09:15。'}
          </p>
        </div>
        <Button
          ref={triggerRef}
          size="sm"
          variant={removed ? 'secondary' : 'danger-text'}
          onClick={removed ? handleRestore : () => void handleRemove()}
        >
          {removed ? '恢复草稿' : '移除草稿'}
        </Button>
      </div>

      <div className="rounded-md border border-border bg-surface px-3 py-2.5">
        <p className="text-xs font-medium text-fg-muted">确认结果</p>
        <p className="mt-1 text-sm text-fg" role="status" aria-live="polite">
          {result}
        </p>
        <p className="mt-1 text-xs text-fg-subtle">按 Esc 关闭弹窗时等同于取消。</p>
      </div>
    </div>
  )
}

export default function ConfirmProviderExample() {
  return (
    <ConfirmProvider>
      <ConfirmDemo />
    </ConfirmProvider>
  )
}
