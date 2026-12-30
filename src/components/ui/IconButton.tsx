import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../cn'
import { Tooltip } from './Tooltip'

export type IconButtonVariant = 'ghost' | 'active' | 'danger'
export type IconButtonSize = 'sm' | 'md'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 无障碍名称（必填）：图标本身 aria-hidden，没有它读屏只剩「按钮」 */
  'aria-label': string
  /** 视觉变体，默认 ghost */
  variant?: IconButtonVariant
  /** 尺寸，默认 md（32px；移动端放大到 44px 触控下限）；sm = 28px 行内紧凑操作 */
  size?: IconButtonSize
  /** 悬停提示文案（可选）：内部自动包 Tooltip，需根部已挂 TooltipProvider */
  tooltip?: string
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  md: 'size-8 max-md:size-11',
  sm: 'size-7',
}

/** 变体完整类串查表（互斥，一次只取一条） */
const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost: 'text-fg-muted hover:bg-surface-hover hover:text-fg hover:shadow-card',
  active: 'bg-accent-soft text-accent shadow-inset hover:brightness-105',
  danger: 'text-fg-muted hover:bg-danger-soft hover:text-danger hover:shadow-card',
}

/**
 * 图标按钮（icon-only）：Kit 中 Button 明确不承接 icon-only 场景，本组件补上
 * 这一原子缺口——统一尺寸 / hover / active / danger / 焦点环，并把 aria-label
 * 设为必填 prop（图标 aria-hidden，无障碍名称必须由调用方提供）。
 * 默认 type="button"，避免在表单内误触发提交。
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = 'ghost', size = 'md', tooltip, className, children, type = 'button', ...rest },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md transition-[background-color,color,box-shadow,filter] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50',
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
  return tooltip ? <Tooltip label={tooltip}>{button}</Tooltip> : button
})
