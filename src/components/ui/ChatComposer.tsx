import type { FC, KeyboardEvent, ReactNode, TextareaHTMLAttributes } from 'react'
import { IconArrowUp, IconStop } from '../../icons'
import { Textarea } from './Textarea'
import { cn } from '../../cn'

export interface ChatComposerLabels {
  /** 发送按钮文案，默认「发送」；0.8.0 起为按钮的 aria-label（icon-only） */
  send: string
  /** 停止按钮文案，默认「停止」；0.8.0 起为按钮的 aria-label（icon-only） */
  stop: string
}

export interface ChatComposerProps {
  /** 受控文本 */
  value: string
  onValueChange: (value: string) => void
  /** Enter 提交；收到 trim 后文本，空串不触发 */
  onSubmit: (text: string) => void
  /** true 时显示「停止」替代「发送」；不拦截 Enter（流式中提交的语义由消费方在 onSubmit 决定） */
  busy?: boolean
  /** busy 时点击「停止」 */
  onStop?: () => void
  /** 整体禁用（无会话 / 未选模型） */
  disabled?: boolean
  placeholder?: string
  /** 最少显示行数，默认 2；也是 textarea 的 rows 属性 */
  minRows?: number
  /** 最多显示行数（默认 5），超出后内部滚动 */
  maxRows?: number
  /** 提示行（快捷键说明等），渲染在输入框下方 */
  hint?: ReactNode
  /** 透传给原生 textarea（aria-label / id / autoFocus 等）；value / onChange / onKeyDown 由组件接管 */
  textareaProps?: TextareaHTMLAttributes<HTMLTextAreaElement>
  /**
   * 框内附属内容，渲染在输入框右下角、发送/停止按钮的左侧（如上下文使用率圆环）。
   * 建议尺寸不超过 `size-8`（32px）——插槽已按此宽度预留右内距（`pr-20`），
   * 超出宽度会压到输入文本，由消费方自行负责。传 falsy 时不渲染插槽，DOM 与 0.8.0 一致。
   */
  accessory?: ReactNode
  /** 文案覆盖，默认简体中文（同 Pagination / FilterBar 模式） */
  labels?: Partial<ChatComposerLabels>
}

const DEFAULT_LABELS: ChatComposerLabels = {
  send: '发送',
  stop: '停止',
}

/** 行数 → 高度：行高 20px（dense text-sm 默认）+ chrome 50px（pt 8 + pb 40 + border 2）。 */
const ROW_PX = 20
const CHROME_PX = 50

/** 行数 → min-h 类查表（1–12 档，类名字面量供 Tailwind 扫描；kit 无 tailwind-merge 不动态拼接）。 */
const MIN_H: Record<number, string> = {
  1: 'min-h-[70px]',
  2: 'min-h-[90px]',
  3: 'min-h-[110px]',
  4: 'min-h-[130px]',
  5: 'min-h-[150px]',
  6: 'min-h-[170px]',
  7: 'min-h-[190px]',
  8: 'min-h-[210px]',
  9: 'min-h-[230px]',
  10: 'min-h-[250px]',
  11: 'min-h-[270px]',
  12: 'min-h-[290px]',
}

/** 行数 → max-h 类查表（1–12 档）。 */
const MAX_H: Record<number, string> = {
  1: 'max-h-[70px]',
  2: 'max-h-[90px]',
  3: 'max-h-[110px]',
  4: 'max-h-[130px]',
  5: 'max-h-[150px]',
  6: 'max-h-[170px]',
  7: 'max-h-[190px]',
  8: 'max-h-[210px]',
  9: 'max-h-[230px]',
  10: 'max-h-[250px]',
  11: 'max-h-[270px]',
  12: 'max-h-[290px]',
}

/**
 * 布局类：自适应高度 + 占满整行 + 底部内边距给按钮留位。
 * `pb-10` 不能动：高度公式 CHROME_PX = 50 已把 pt 8 + pb 40 + border 2 写死进
 * ROW_PX/CHROME_PX 查表，改 pb 会让 min-h / max-h 与真实高度错位。
 * 右侧内距随 accessory 有无切换，见 TEXTAREA_PR。
 */
const TEXTAREA_LAYOUT = 'field-sizing-content w-full resize-none pb-10'

/**
 * 右侧内距查表（类名必须是字面量，Tailwind 靠扫源码发现类名，不能动态拼接）。
 * - 无 accessory：`pr-12`（48px = 按钮 right-2 的 8px + size-8 的 32px + 8px 间隙），0.8.0 原样
 * - 有 accessory：`pr-20`（80px = 插槽 right-12 的 48px + 32px 插槽宽），文本不会压到插槽
 */
const TEXTAREA_PR: Record<'withAccessory' | 'withoutAccessory', string> = {
  withAccessory: 'pr-20',
  withoutAccessory: 'pr-12',
}

/**
 * accessory 插槽容器：绝对定位在框内右下角、发送按钮左侧。
 * right-12 = 48px，正好是按钮（right-2 + size-8）的左边缘，两者之间无空隙；
 * 不用 z-index——插槽在 DOM 中先于按钮，按钮靠后自然盖在其上方。
 */
const ACCESSORY_SLOT_CLASS = 'absolute bottom-2 right-12 flex items-center'

/** 框内右下角圆形图标按钮，类串一次写全（kit 无 tailwind-merge，不与外部类叠加）。 */
const ACTION_BUTTON_CLASS =
  'absolute bottom-2 right-2 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft disabled:pointer-events-none disabled:opacity-50'

/** 发送/停止按钮：icon-only，aria-label 取 labels（读屏与 getByRole(name) 查询不受形态变化影响）。 */
function ComposerActionButton({
  busy,
  sendLabel,
  stopLabel,
  disabled,
  onSubmit,
  onStop,
}: {
  busy: boolean
  sendLabel: string
  stopLabel: string
  disabled: boolean
  onSubmit: () => void
  onStop?: () => void
}) {
  return (
    <button
      type="button"
      className={ACTION_BUTTON_CLASS}
      aria-label={busy ? stopLabel : sendLabel}
      disabled={busy ? false : disabled}
      onClick={busy ? onStop : onSubmit}
    >
      {busy ? <IconStop size={14} /> : <IconArrowUp size={14} />}
    </button>
  )
}

/**
 * 聊天输入件：自适应高度 textarea（`field-sizing: content`，minRows 起步、maxRows 后内部滚动）
 * + 框内右下角圆形发送/停止按钮（↑ 发送 / ■ 停止，aria-label 为 labels 文案）+ 可选提示行。
 * 0.9.0 起支持 `accessory`：放在右下角、按钮左侧的附属插槽（如上下文使用率圆环）。
 * Enter 提交、Shift+Enter 换行、IME 合成中不提交；disabled 时 Enter 不触发；busy 只换按钮
 * 不拦截 Enter（排队发送还是执行命令由消费方在 onSubmit 里决定）。
 * 组件不持有文本，value / onValueChange 全由消费方控制。
 */
export const ChatComposer: FC<ChatComposerProps> = function ChatComposer({
  value,
  onValueChange,
  onSubmit,
  busy = false,
  onStop,
  disabled = false,
  placeholder,
  minRows = 2,
  maxRows = 5,
  hint,
  textareaProps,
  accessory,
  labels,
}) {
  const l = { ...DEFAULT_LABELS, ...labels }

  const submit = () => {
    const text = value.trim()
    if (text) onSubmit(text)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    if (disabled) return
    submit()
  }

  const minInTable = minRows in MIN_H
  const maxInTable = maxRows in MAX_H

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Textarea
          {...textareaProps}
          dense
          rows={minRows}
          className={cn(
            TEXTAREA_LAYOUT,
            accessory ? TEXTAREA_PR.withAccessory : TEXTAREA_PR.withoutAccessory,
            MIN_H[minRows] ?? '',
            MAX_H[maxRows] ?? '',
            textareaProps?.className,
          )}
          style={{
            ...(minInTable ? undefined : { minHeight: `${ROW_PX * minRows + CHROME_PX}px` }),
            ...(maxInTable ? undefined : { maxHeight: `${ROW_PX * maxRows + CHROME_PX}px` }),
            ...textareaProps?.style,
          }}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
        />
        {/* accessory 为 falsy 时不渲染容器，保证不传时 DOM 与 0.8.0 逐字一致 */}
        {accessory ? <div className={ACCESSORY_SLOT_CLASS}>{accessory}</div> : null}
        <ComposerActionButton
          busy={busy}
          sendLabel={l.send}
          stopLabel={l.stop}
          disabled={disabled || value.trim() === ''}
          onSubmit={submit}
          onStop={onStop}
        />
      </div>
      {hint ? <div className="mt-2 text-xs text-fg-subtle">{hint}</div> : null}
    </div>
  )
}
