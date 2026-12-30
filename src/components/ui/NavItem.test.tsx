import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NavItem } from './NavItem'

describe('NavItem 导航行', () => {
  it('默认未选中：弱化字色 + hover 换底，无 aria-current', () => {
    render(<NavItem>对话</NavItem>)
    const item = screen.getByRole('button', { name: '对话' })
    expect(item).toHaveClass('text-fg-muted')
    expect(item.className).toContain('hover:bg-surface-hover')
    expect(item).not.toHaveAttribute('aria-current')
  })

  it('active：accent soft 底 + accent 字色 + aria-current=page', () => {
    render(<NavItem active>设置</NavItem>)
    const item = screen.getByRole('button', { name: '设置' })
    expect(item).toHaveClass('bg-accent-soft', 'text-accent', 'shadow-card')
    expect(item).toHaveAttribute('aria-current', 'page')
  })

  it('渲染图标槽并透传点击', () => {
    const onClick = vi.fn()
    render(
      <NavItem icon={<svg data-testid="nav-icon" />} onClick={onClick}>
        笔记
      </NavItem>,
    )
    expect(screen.getByTestId('nav-icon')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '笔记' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('默认 type=button，className 追加不丢基础类', () => {
    render(<NavItem className="mt-1">记忆</NavItem>)
    const item = screen.getByRole('button', { name: '记忆' })
    expect(item).toHaveAttribute('type', 'button')
    expect(item).toHaveClass('mt-1', 'flex', 'w-full', 'items-center')
  })
})
