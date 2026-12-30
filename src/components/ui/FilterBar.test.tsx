import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FilterBar } from './FilterBar'
import { Input } from './Input'

describe('FilterBar 查询条', () => {
  it('点击查询触发 onSearch', () => {
    const onSearch = vi.fn()
    render(
      <FilterBar onSearch={onSearch}>
        <Input placeholder="关键词" />
      </FilterBar>,
    )
    fireEvent.click(screen.getByRole('button', { name: '查询' }))
    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('回车提交表单同样触发 onSearch', () => {
    const onSearch = vi.fn()
    render(
      <FilterBar onSearch={onSearch}>
        <Input placeholder="关键词" />
      </FilterBar>,
    )
    fireEvent.submit(screen.getByRole('button', { name: '查询' }).closest('form')!)
    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('点击重置触发 onReset，且不提交表单', () => {
    const onReset = vi.fn()
    const onSearch = vi.fn()
    render(
      <FilterBar onSearch={onSearch} onReset={onReset}>
        <Input />
      </FilterBar>,
    )
    fireEvent.click(screen.getByRole('button', { name: '重置' }))
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('无 onSearch / onReset 时不渲染对应按钮', () => {
    render(
      <FilterBar>
        <Input />
      </FilterBar>,
    )
    expect(screen.queryByRole('button', { name: '查询' })).toBeNull()
    expect(screen.queryByRole('button', { name: '重置' })).toBeNull()
  })

  it('labels 覆盖默认文案', () => {
    render(
      <FilterBar onSearch={() => {}} onReset={() => {}} labels={{ search: 'Search', reset: 'Reset' }}>
        <Input />
      </FilterBar>,
    )
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument()
  })

  it('查询条以 shadow-card 承托，聚焦时抬升为 shadow-raised', () => {
    const { container } = render(
      <FilterBar onSearch={() => {}}>
        <Input aria-label="关键词" />
      </FilterBar>,
    )
    const form = container.querySelector('form')!
    expect(form).toHaveClass('shadow-card', 'transition-shadow', 'focus-within:shadow-raised')
    expect(form.className).not.toMatch(/shadow-sm/)
  })
})
