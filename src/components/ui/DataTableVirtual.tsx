import { observeElementRect, useVirtualizer } from '@tanstack/react-virtual'
import { useCallback, useLayoutEffect, type ReactNode, type RefObject } from 'react'
import { TableBody } from './Table'

export interface DataTableVirtualOptions {
  /** 未测量的逻辑行高度，默认 41px。 */
  estimateSize?: number
  /** 视口前后各保留的行数，默认 5。 */
  overscan?: number
}

function Spacer({ height, span }: { height: number; span: number }) {
  if (height <= 0) return null
  return (
    <tbody aria-hidden="true">
      <tr aria-hidden="true"><td colSpan={span} style={{ height, padding: 0, border: 0 }} /></tr>
    </tbody>
  )
}

export function VirtualRows<R extends { id: string }>({
  table, rows, span, options, headerHeight, page, renderRow,
}: {
  table: RefObject<HTMLTableElement | null>
  rows: R[]
  span: number
  options: boolean | DataTableVirtualOptions
  headerHeight: number
  page?: number
  renderRow: (row: R, index: number) => ReactNode
}) {
  const { estimateSize = 41, overscan = 5 } = typeof options === 'object' ? options : {}
  const estimate = Number.isFinite(estimateSize) && estimateSize > 0 ? estimateSize : 41
  const getItemKey = useCallback((index: number) => rows[index].id, [rows])
  const virtualizer = useVirtualizer<HTMLDivElement, HTMLTableSectionElement>({
    count: rows.length,
    getScrollElement: () => table.current?.parentElement as HTMLDivElement | null,
    getItemKey,
    estimateSize: () => estimate,
    overscan: Number.isSafeInteger(overscan) && overscan >= 0 ? overscan : 5,
    scrollMargin: headerHeight,
    initialRect: { width: 0, height: 360 },
    observeElementRect: (instance, update) => observeElementRect(instance, (rect) => {
      if (rect.height) update(rect)
    }),
    measureElement: (element) => element.getBoundingClientRect().height || estimate,
  })
  useLayoutEffect(() => {
    const viewport = table.current?.parentElement
    if (viewport) viewport.scrollTop = 0
  }, [page, table])

  const items = virtualizer.getVirtualItems()
  const top = (items[0]?.start ?? headerHeight) - headerHeight
  const bottom = virtualizer.getTotalSize() - ((items.at(-1)?.end ?? headerHeight) - headerHeight)
  return (
    <>
      <Spacer height={top} span={span} />
      {items.map(({ key, index }) => (
        // 每个 tbody 包含一条数据及其可选的汇总和详情，共同参与行高测量。
        <TableBody key={key} data-index={index} ref={virtualizer.measureElement} className="border-b border-border">
          {renderRow(rows[index], index)}
        </TableBody>
      ))}
      <Spacer height={bottom} span={span} />
    </>
  )
}
