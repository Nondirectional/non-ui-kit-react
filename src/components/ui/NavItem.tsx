import { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../cn'

export interface NavItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 当前选中项（纵向导航栏的 active 行） */
  active?: boolean
  /** 左侧图标 */
  icon?: ReactNode
}

/**
 * 导航行（侧栏/设置分类/菜单）：统一 active 态配色与图标槽，替代消费方
 * 各自手写的 `bg-accent-soft text-accent` / `text-fg-muted hover:bg-surface-hover`
 * 类串。默认 type="button"；激活时输出 aria-current="page"。
 */
export const NavItem = forwardRef<HTMLButtonElement, NavItemProps>(function NavItem(
  { active = false, icon, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50',
        active
          ? 'bg-accent-soft text-accent shadow-card'
          : 'text-fg-muted hover:bg-surface-hover hover:text-fg',
        className,
      )}
      {...rest}
    >
      {icon && <span className="flex size-4 shrink-0 items-center justify-center">{icon}</span>}
      <span className="min-w-0 truncate">{children}</span>
    </button>
  )
})
