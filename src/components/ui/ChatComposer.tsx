import type {
  ClipboardEvent,
  DragEvent,
  FC,
  KeyboardEvent,
  ReactNode,
  TextareaHTMLAttributes,
} from 'react'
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
  /** 点击发送或按 Enter 时收到 trim 后的正文，仅在 hasAttachments 为 true 时可收到空串 */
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
   * 框内上方附件区（chip 条等），0.10.0 起。渲染在 relative 容器的第一个子节点、textarea 之前，
   * 处在正常流中，因此会自然把外层容器撑高；textarea 自身的高度数学（ROW_PX / CHROME_PX）不受影响。
   * 传 falsy 时不渲染容器，DOM 结构与 0.9.0 一致。
   */
  attachments?: ReactNode
  /** 是否有可发送的附件，默认 false。由调用方管理和清空附件，不从 attachments 插槽推断。 */
  hasAttachments?: boolean
  /**
   * 0.10.0 起。textarea 的 paste 回调：直接透传给原生 textarea（Textarea 的 `...rest`）。
   * 消费方在回调里 `preventDefault()` 即可阻止原生粘贴（随后自行处理剪贴板里的图片/文件）。
   * 与 `textareaProps.onPaste` 同时存在时两者都调用，本 prop 先。详见 mergeTextareaHandler。
   */
  onPaste?: (event: ClipboardEvent<HTMLTextAreaElement>) => void
  /** 0.10.0 起。textarea 的 drop 回调，语义同 onPaste（消费方自行 `preventDefault()` 接管拖入的文件）。 */
  onDrop?: (event: DragEvent<HTMLTextAreaElement>) => void
  /**
   * 框内附属内容，渲染在输入框右下角、发送/停止按钮的左侧（如上下文使用率圆环）。
   * 右内距按 `accessoryWidth` 预留（默认 32 = `size-8`，对应 `pr-20`），
   * 超出预留宽度会压到输入文本，由消费方负责。传 falsy 时不渲染插槽，DOM 与 0.8.0 一致。
   */
  accessory?: ReactNode
  /**
   * 0.10.0 起。accessory 的宽度（px），默认 32。仅决定 textarea 右侧留白 = 48 + accessoryWidth：
   * kit 认识的档位（32 / 64 / 96）走 Tailwind 类，其他值走内联 `paddingRight`。
   * `accessory` 为 falsy 时本 prop 被忽略（仍 `pr-12`）。
   */
  accessoryWidth?: number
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
 * 右侧内距随 accessory 有无与 accessoryWidth 切换，见 TEXTAREA_PR_WITHOUT_ACCESSORY / ACCESSORY_PR。
 */
const TEXTAREA_LAYOUT = 'field-sizing-content w-full resize-none pb-10'

/** 无 accessory 时的右内距：`pr-12`（48px = 按钮 right-2 的 8px + size-8 的 32px + 8px 间隙），0.8.0 原样 */
const TEXTAREA_PR_WITHOUT_ACCESSORY = 'pr-12'

/**
 * accessory 右侧固定预留：插槽 `right-12` 的 48px（插槽左边缘到输入框右边框）。
 * textarea 的 paddingRight 永远 = 48 + accessoryWidth。
 */
const ACCESSORY_RIGHT_PX = 48

/**
 * accessory 宽度（px）→ 右内距类查表（类名必须是字面量，Tailwind 靠扫源码发现类名，不能动态拼接）。
 * 只登记 kit 认识的档位，值都是 48 + 宽度后换算出的 Tailwind 间距刻度：
 * - 32 → `pr-20`（80px），默认档，与 0.9.0 逐字一致
 * - 64 → `pr-28`（112px）
 * - 96 → `pr-36`（144px）
 * 其他宽度不在表里，走内联 `style.paddingRight`（与 minRows / maxRows 越界走内联 minHeight 同一模式）。
 */
const ACCESSORY_PR: Record<number, string> = {
  32: 'pr-20',
  64: 'pr-28',
  96: 'pr-36',
}

/**
 * accessory 插槽容器：绝对定位在框内右下角、发送按钮左侧。
 * right-12 = 48px，正好是按钮（right-2 + size-8）的左边缘，两者之间无空隙；
 * 不用 z-index——插槽在 DOM 中先于按钮，按钮靠后自然盖在其上方。
 */
const ACCESSORY_SLOT_CLASS = 'absolute bottom-2 right-12 flex items-center'

/**
 * 附件区容器：relative 容器内、textarea 之前的正常流块。`px-3` / `pt-2` 与 textarea 的内边距对齐，
 * chip 条与输入文字的左右边界一致。类名固定，消费方只负责内容。
 */
const ATTACHMENTS_SLOT_CLASS = 'flex flex-wrap gap-1 px-3 pt-2'

/** 框内右下角圆形图标按钮，类串一次写全（kit 无 tailwind-merge，不与外部类叠加）。 */
const ACTION_BUTTON_CLASS =
  'absolute bottom-2 right-2 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg shadow-card transition-colors hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50'

/**
 * 合并「kit 新增的透传回调」与「textareaProps 里的同名原生属性」：两者都存在时都调用，显式 prop 先。
 * - 只有其中一个：原样返回，不额外包一层（函数引用与 0.9.0 一致）
 * - 都没有：返回 undefined，不挂监听（0.9.0 里 paste / drop 完全由消费方经 textareaProps 处理）
 * 顺序约定为「显式 prop 先」：消费方用新 API 时可以先看事件并 `preventDefault()` 决定是否接管，
 * 旧写法（textareaProps.onPaste）仍会被调用到，升级不需要改写。
 */
function mergeTextareaHandler<E>(
  primary: ((event: E) => void) | undefined,
  fallback: ((event: E) => void) | undefined,
) {
  if (!primary) return fallback
  if (!fallback) return primary
  return (event: E) => {
    primary(event)
    fallback(event)
  }
}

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
 * 0.10.0 起支持 `attachments`（框内上方的附件条）、`onPaste` / `onDrop`（透传给原生 textarea 的
 * 粘贴 / 拖放回调，供消费方接管图片与文件）以及 `accessoryWidth`（自定义 accessory 右侧留白）。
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
  attachments,
  hasAttachments = false,
  onPaste,
  onDrop,
  accessory,
  accessoryWidth = 32,
  labels,
}) {
  const l = { ...DEFAULT_LABELS, ...labels }
  const text = value.trim()
  const canSubmit = !disabled && (text.length > 0 || hasAttachments)

  const submit = () => {
    if (canSubmit) onSubmit(text)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    submit()
  }

  const minInTable = minRows in MIN_H
  const maxInTable = maxRows in MAX_H

  // accessory 存在时右内距 = 48 + accessoryWidth：认识的档位查表拿类名，其余走内联 paddingRight。
  // accessory 为 falsy 时忽略 accessoryWidth，仍用 pr-12（0.8.0 / 0.9.0 的既有行为）。
  const accessoryPaddingInTable = accessoryWidth in ACCESSORY_PR
  const textareaPrClass = accessory
    ? ACCESSORY_PR[accessoryWidth] ?? ''
    : TEXTAREA_PR_WITHOUT_ACCESSORY

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        {/* attachments 为 falsy 时不渲染容器：relative 的子节点数与 0.9.0 一致。
            attachments 在正常流里撑高外层容器，textarea 自身的 pb-10 / min-h / max-h 数学不变。 */}
        {attachments ? <div data-slot="attachments" className={ATTACHMENTS_SLOT_CLASS}>{attachments}</div> : null}
        <Textarea
          {...textareaProps}
          dense
          rows={minRows}
          className={cn(
            TEXTAREA_LAYOUT,
            textareaPrClass,
            MIN_H[minRows] ?? '',
            MAX_H[maxRows] ?? '',
            textareaProps?.className,
          )}
          style={{
            ...(minInTable ? undefined : { minHeight: `${ROW_PX * minRows + CHROME_PX}px` }),
            ...(maxInTable ? undefined : { maxHeight: `${ROW_PX * maxRows + CHROME_PX}px` }),
            // 越界档位（如 50）走内联 paddingRight，同 minRows / maxRows 越界模式；
            // textareaProps.style 仍最后展开，消费方覆盖优先级不变
            ...(accessory && !accessoryPaddingInTable
              ? { paddingRight: `${ACCESSORY_RIGHT_PX + accessoryWidth}px` }
              : undefined),
            ...textareaProps?.style,
          }}
          onPaste={mergeTextareaHandler(onPaste, textareaProps?.onPaste)}
          onDrop={mergeTextareaHandler(onDrop, textareaProps?.onDrop)}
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
          disabled={!canSubmit}
          onSubmit={submit}
          onStop={onStop}
        />
      </div>
      {hint ? <div className="mt-2 text-xs text-fg-subtle">{hint}</div> : null}
    </div>
  )
}
