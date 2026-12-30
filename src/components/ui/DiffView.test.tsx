import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DiffView } from './DiffView'
import { diffLines } from '../../utils/diff'

describe('DiffView 渲染', () => {
  it('按行渲染 del/add/ctx 并带语义色类', () => {
    const { container } = render(<DiffView rows={diffLines('a\nold', 'a\nnew').lines} />)
    const rows = container.querySelectorAll('div.flex.gap-2')
    expect(rows).toHaveLength(3)
    expect(rows[1]).toHaveClass('bg-danger-soft', 'text-danger')
    expect(rows[2]).toHaveClass('bg-success-soft', 'text-success')
    expect(screen.getByText('old')).toBeInTheDocument()
    expect(screen.getByText('new')).toBeInTheDocument()
  })

  it('超过 maxLines 时截断并显示提示行', () => {
    const rows = diffLines('', Array.from({ length: 10 }, (_, i) => `line-${i}`).join('\n')).lines
    render(<DiffView rows={rows} maxLines={3} />)
    expect(screen.getByText('line-0')).toBeInTheDocument()
    expect(screen.queryByText('line-3')).toBeNull()
    expect(screen.getByText('仅显示前 3 行，另有 7 行未显示')).toBeInTheDocument()
  })

  it('空文本行渲染为不换行占位符', () => {
    const { container } = render(<DiffView rows={[{ type: 'ctx', text: '' }]} />)
    expect(container.textContent).toContain('\u00A0')
  })

  it('className 追加不丢基础类', () => {
    const { container } = render(<DiffView rows={[]} className="mt-2" />)
    expect(container.firstElementChild).toHaveClass('mt-2', 'overflow-auto', 'rounded-md', 'border', 'shadow-card')
  })
})
