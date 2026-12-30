import { forwardRef } from 'react'
import type { ReactNode } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { cn } from '../../cn'

/**
 * 分段选择器容器：`bg-sidebar` 内凹底 + 细边框，内含若干个等高的段。
 * 与 Tabs 的分工见 llms.txt——切「内容面板」用 Tabs（role=tablist），
 * 选「一个取值」用本组件（role=radiogroup，←/→ 漫游即选，Radix 内建）。
 *
 * 视觉刻意与 Tabs 区分：Tabs 选中是 accent 实心胶囊，这里选中是「亮一档的
 * surface 药丸 + 细边框」，accent 只留给 focus ring——高饱和实心用于设置行会
 * 抢走主操作的注意力。
 */
const CONTAINER_CLASS =
  'inline-flex items-center gap-0.5 rounded-md border border-border bg-sidebar p-0.5 shadow-inset'

/**
 * 单个段：未选 `text-fg-muted` 悬停转 `text-fg`；选中凸起 `bg-surface` +
 * `border-border-strong` + `text-fg`。边框常驻且未选为透明，避免选中时
 * 因多出 1px 边框而抖动（本库无 tailwind-merge，类串一条到底、不靠覆盖）。
 */
const ITEM_CLASS =
  'inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border border-transparent px-3.5 py-1 text-sm font-medium text-fg-muted transition-[background-color,border-color,color,box-shadow] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50 data-[state=checked]:border-border-strong data-[state=checked]:bg-surface data-[state=checked]:text-fg data-[state=checked]:shadow-card'

/**
 * 分段单选器（Radix RadioGroup 薄封装）：受控 `value` + `onValueChange`；
 * 不传 `value` 时 Radix 原生支持 `defaultValue` 非受控（Android 侧只做受控，
 * 见 design 「有意差异」）。`name` / `form` / `required` 由 Radix 透传白送。
 *
 * `orientation` 固定 horizontal：竖排分段无场景，且 Radix 的 Arrow 轴由它决定，
 * 暴露出去等于让消费方悄悄改掉键盘行为。
 */
export interface SegmentedControlProps
  extends Omit<RadioGroupPrimitive.RadioGroupProps, 'orientation'> {}

export const SegmentedControl = forwardRef<HTMLDivElement, SegmentedControlProps>(
  function SegmentedControl({ className, ...rest }, ref) {
    return (
      <RadioGroupPrimitive.Root
        ref={ref}
        {...rest}
        orientation="horizontal"
        className={cn(CONTAINER_CLASS, className)}
      />
    )
  },
)

/**
 * 单个段：`icon` + `children` 都给了就是「图标 + 文案」，只给 `children` 是纯文案，
 * 只给 `icon` 是纯图标（此时必须给 `aria-label` / `aria-labelledby`，否则读屏
 * 无可访问名——开发环境告警，生产静默不打断渲染）。
 *
 * 可访问名由 Radix 的 button 文本内容天然提供；`aria-checked` / 键盘漫游由
 * RadioGroup 维护，本组件不碰。
 */
export interface SegmentedControlItemProps
  extends Omit<RadioGroupPrimitive.RadioGroupItemProps, 'children'> {
  /** 段上文案；纯图标段留空 */
  children?: ReactNode
  /** 图标节点（建议 16px，取 currentColor，如 kit 的 `<IconSun size={16} />`） */
  icon?: ReactNode
}

export const SegmentedControlItem = forwardRef<HTMLButtonElement, SegmentedControlItemProps>(
  function SegmentedControlItem({ children, icon, className, ...rest }, ref) {
    if (
      import.meta.env.DEV &&
      icon != null &&
      children == null &&
      rest['aria-label'] == null &&
      rest['aria-labelledby'] == null
    ) {
      console.warn(
        '[SegmentedControl] 纯图标段缺少 aria-label / aria-labelledby，读屏无可访问名：',
        rest.value,
      )
    }
    return (
      <RadioGroupPrimitive.Item
        ref={ref}
        className={cn(ITEM_CLASS, className)}
        {...rest}
      >
        {icon}
        {children}
      </RadioGroupPrimitive.Item>
    )
  },
)
