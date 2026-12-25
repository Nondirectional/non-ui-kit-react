import { useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from 'react'
import type { Column } from './DataTable'
import { Select, SelectItem } from './Select'

export type DataTableDensity = 'compact' | 'normal' | 'comfortable'

export interface LayoutProps<T> {
  columnSettings?: boolean
  /** 开启列设置后按此标识保存列宽、顺序和显隐。 */
  columnStorageKey?: string
  /** 限制滚动区高度，固定表头时默认 360px。 */
  maxHeight?: number | string
  stickyHeader?: boolean
  /** 传入时由外部控制密度。 */
  density?: DataTableDensity
  densitySelector?: boolean
  onDensityChange?: (density: DataTableDensity) => void
  /** 传入时显示详情开关，展开状态跟随 rowKey。 */
  renderExpandedRow?: (row: T) => ReactNode
}

function useMeasurements(signature: string) {
  const ref = useRef<HTMLTableElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0, cells: [] as number[] })

  useLayoutEffect(() => {
    const viewport = ref.current?.parentElement
    const header = ref.current?.tHead
    if (!signature || !viewport || !header) return

    // 从实际表头读取百分比、自动列宽以及内容撑开的宽度，保留亚像素。
    const cells = Array.from(header.rows[header.rows.length - 1].cells)
    const measure = () => {
      const width = viewport.clientWidth
      const height = header.getBoundingClientRect().height
      const widths = cells.map((cell) => cell.getBoundingClientRect().width)
      setSize((prev) => prev.width === width && prev.height === height &&
        prev.cells.length === widths.length && widths.every((w, i) => w === prev.cells[i])
        ? prev : { width, height, cells: widths })
    }
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(header)
    for (const cell of cells) observer.observe(cell, { box: 'border-box' })
    return () => observer.disconnect()
  }, [signature])

  return { ref, ...size }
}

export function useTableLayout<T>(
  visible: Column<T>[],
  selection: boolean,
  props: LayoutProps<T>,
  widths: Map<string, number>,
  virtual: boolean,
) {
  const { stickyHeader, renderExpandedRow, densitySelector, onDensityChange } = props
  const [local, setLocal] = useState<DataTableDensity>('normal')
  const density = props.density ?? local
  const paddingBlock = density === 'normal' ? undefined : density === 'compact' ? 4 : 12
  const selector = densitySelector && (
    <Select
      width="auto"
      aria-label="表格密度"
      value={density}
      disabled={props.density !== undefined && !onDensityChange}
      onValueChange={(value) => {
        if (value !== 'normal' && value !== 'compact' && value !== 'comfortable') return
        if (props.density === undefined) setLocal(value)
        onDensityChange?.(value)
      }}
    >
      <SelectItem value="compact">紧凑</SelectItem>
      <SelectItem value="normal">标准</SelectItem>
      <SelectItem value="comfortable">宽松</SelectItem>
    </Select>
  )

  const left = visible.filter((column) => column.fixed === 'left')
  const right = visible.filter((column) => column.fixed === 'right')
  const columns = [...left, ...visible.filter((column) => !column.fixed), ...right]
  const prefix = Number(selection) + Number(!!renderExpandedRow)
  const span = prefix + columns.length
  const enabled = !!(virtual || props.columnSettings || left.length || right.length || stickyHeader || renderExpandedRow)
  const signature = enabled ? JSON.stringify([
    virtual, selection, !!renderExpandedRow, columns.map((c) => [c.key, c.width, c.minWidth, c.headerPath, widths.get(c.key)]),
  ]) : ''
  const { ref, width, height, cells } = useMeasurements(signature)

  // 窄屏预留中间滚动空间。左侧选择/展开与首个固定列一起固定，右侧从最外列起算。
  const offsets = new Map<number, CSSProperties>()
  let start = 0
  let end = 0
  const budget = Math.max(0, width - 96)
  if (cells.length === span && width) {
    if (left.length && cells.slice(0, prefix + 1).reduce((sum, w) => sum + w, 0) <= budget) {
      for (let i = 0; i < prefix + left.length && start + cells[i] <= budget; i++) {
        offsets.set(i, { left: start })
        start += cells[i]
      }
    }
    for (let i = span - 1; i >= span - right.length && start + end + cells[i] <= budget; i--) {
      offsets.set(i, { right: end })
      end += cells[i]
    }
  }

  // 按当前可见叶列合并相邻且祖先路径相同的表头，不能跨越实际固定边界。
  const depth = columns.reduce((max, c) => Math.max(max, c.headerPath?.length ?? 0), 0)
  const bands = Array.from({ length: depth }, (_, level) => {
    const groups: { id: string; title?: string; index: number; span: number }[] = []
    columns.forEach((column, i) => {
      const index = prefix + i
      const side = offsets.has(index) ? column.fixed : undefined
      const id = JSON.stringify([side, column.headerPath?.slice(0, level + 1)])
      const previous = groups[groups.length - 1]
      if (previous?.id === id) previous.span++
      else groups.push({ id, title: column.headerPath?.[level], index, span: 1 })
    })
    return groups
  })

  function cellStyle(index: number, header = false): CSSProperties {
    const offset = offsets.get(index)
    const top = header && stickyHeader
    if (!offset && !top) return { paddingBlock }
    return {
      paddingBlock,
      position: 'sticky',
      top: top && !depth ? 0 : undefined,
      ...offset,
      zIndex: top ? (offset ? 3 : 2) : 1,
      backgroundColor: 'var(--surface)',
      boxShadow: top ? 'inset 0 -1px var(--border)' : undefined,
    }
  }

  // 浏览器的 Tab 自动滚动只检查容器边界，控件可能仍被固定单元格挡住。
  function revealFocus(event: FocusEvent<HTMLTableElement>) {
    const viewport = event.currentTarget.parentElement
    const cell = event.target.closest<HTMLTableCellElement>('th,td')
    if (!viewport || !cell || cell.closest('table') !== event.currentTarget) return
    const bounds = viewport.getBoundingClientRect()
    const target = event.target.getBoundingClientRect()
    if (stickyHeader && cell.tagName === 'TD' && target.top < bounds.top + height) {
      viewport.scrollTop += target.top - bounds.top - height - 3
    }
    if (cell.colSpan > 1 || offsets.has(cell.cellIndex) || (!start && !end)) return
    const min = bounds.left + start + 3
    const max = bounds.left + width - end - 3
    if (target.left < min) viewport.scrollLeft += target.left - min
    else if (target.right > max) viewport.scrollLeft += target.right - max
  }

  const viewportStyle: CSSProperties = {
    maxHeight: props.maxHeight ?? (stickyHeader || virtual ? 360 : undefined),
    overflowAnchor: virtual ? 'none' : undefined,
    isolation: enabled ? 'isolate' : undefined,
    scrollPaddingTop: stickyHeader ? height : undefined,
    scrollPaddingLeft: start || undefined,
    scrollPaddingRight: end || undefined,
  }
  return {
    bands, columns, selector, ref, height, viewportStyle, span, prefix, cellStyle, width, cells,
    revealFocus: stickyHeader || offsets.size ? revealFocus : undefined,
  }
}
