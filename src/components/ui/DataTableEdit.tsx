import { useCallback, useId, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { Input } from './Input'

export interface DataTableEdit<T> {
  /** 返回错误提示阻止提交，空值表示通过。 */
  validate?: (value: string, row: T) => string | undefined
  /** 消费方负责转换输入并回写数据。抛错或拒绝 Promise 会保留草稿。 */
  onCommit: (value: string, row: T) => void | Promise<void>
}

interface Draft {
  value: string
  pending?: boolean
  error?: string
}

// 每张表独立持有草稿，输入时只更新当前编辑器。离屏提交完成后，新挂载的实例也能收到结果。
export function createDrafts() {
  const values = new Map<string, Draft>()
  const listeners = new Map<string, () => void>()
  return {
    get: (id: string) => values.get(id),
    set(id: string, draft?: Draft) {
      if (draft) values.set(id, draft)
      else values.delete(id)
      listeners.get(id)?.()
    },
    subscribe(id: string, notify: () => void) {
      listeners.set(id, notify)
      return () => { listeners.delete(id) }
    },
  }
}

const action = 'rounded-sm px-1 text-xs text-accent hover:underline focus-visible:ring-2 focus-visible:ring-focus'

export function EditableValue<T>({ drafts, id, label, value, row, edit, children }: {
  drafts: ReturnType<typeof createDrafts>
  id: string
  label: string
  value: string
  row: T
  edit: DataTableEdit<T>
  children: ReactNode
}) {
  const read = () => drafts.get(id)
  const errorId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const editor = useRef<HTMLSpanElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const focus = useRef(false)
  // 异步提交期间单元格可能已被回收。由当前挂载的实例在替换控件前记录焦点。
  const subscribe = useCallback((notify: () => void) => drafts.subscribe(id, () => {
    const next = drafts.get(id)
    if ((!next || next.error) && editor.current?.contains(document.activeElement)) {
      focus.current = true
    }
    notify()
  }), [drafts, id])
  const draft = useSyncExternalStore(subscribe, read, read)

  useLayoutEffect(() => {
    if (!focus.current) return
    focus.current = false
    if (draft) input.current?.focus()
    else trigger.current?.focus()
  }, [draft])

  function finish(error?: string) {
    drafts.set(id, error && draft ? { value: draft.value, error } : undefined)
  }

  async function submit() {
    if (!draft || read()?.pending) return
    try {
      const error = edit.validate?.(draft.value, row)
      if (error) return finish(error)
      drafts.set(id, { value: draft.value, pending: true })
      await edit.onCommit(draft.value, row)
      finish()
    } catch (error) {
      finish(error instanceof Error && error.message ? error.message : '保存失败，请重试')
    }
  }

  if (!draft) {
    return (
      <>
        {children}
        <button
          ref={trigger}
          type="button"
          className={action}
          aria-label={'编辑' + label}
          onClick={() => {
            focus.current = true
            drafts.set(id, { value })
          }}
        >编辑</button>
      </>
    )
  }

  return (
    <span
      ref={editor}
      className="inline-flex max-w-full flex-wrap items-center gap-1"
      aria-busy={draft.pending}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return
        if (draft.pending) {
          if (event.key === 'Enter') event.preventDefault()
          return
        }
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          finish()
        } else if (event.key === 'Enter' && event.target === input.current) {
          event.preventDefault()
          void submit()
        }
      }}
    >
      <Input
        ref={input}
        style={{ width: '8rem', maxWidth: '100%' }}
        aria-label={label}
        aria-invalid={!!draft.error}
        aria-describedby={draft.error ? errorId : undefined}
        readOnly={draft.pending}
        value={draft.value}
        onChange={(event) => drafts.set(id, { value: event.target.value })}
      />
      <button type="button" className={action} aria-disabled={draft.pending} onClick={submit}>
        {draft.pending ? '保存中' : '保存'}
      </button>
      <button type="button" className={action} aria-disabled={draft.pending}
        onClick={() => { if (!draft.pending) finish() }}>取消</button>
      {draft.error && <span id={errorId} role="alert" className="basis-full text-xs text-danger">{draft.error}</span>}
    </span>
  )
}
