import { useState } from 'react'
import { Pagination } from '@non/ui'

interface PurchaseOrder {
  id: string
  store: string
  summary: string
}

const PURCHASE_ORDERS: PurchaseOrder[] = [
  { id: 'PO-1048', store: '梧桐店', summary: '冷萃豆 8 袋' },
  { id: 'PO-1047', store: '静安店', summary: '燕麦奶 12 盒' },
  { id: 'PO-1046', store: '徐汇店', summary: '滤纸 20 包' },
  { id: 'PO-1045', store: '梧桐店', summary: '桂花糖浆 6 瓶' },
  { id: 'PO-1044', store: '静安店', summary: '冷萃杯 24 个' },
  { id: 'PO-1043', store: '徐汇店', summary: '咖啡豆 15 袋' },
  { id: 'PO-1042', store: '梧桐店', summary: '打包袋 100 个' },
  { id: 'PO-1041', store: '静安店', summary: '清洁片 4 盒' },
]

const PAGE_SIZE_OPTIONS = [3, 6]

export default function PaginationExample() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(3)
  const totalPages = Math.max(1, Math.ceil(PURCHASE_ORDERS.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * pageSize
  const visibleOrders = PURCHASE_ORDERS.slice(startIndex, startIndex + pageSize)
  const endIndex = startIndex + visibleOrders.length

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPage)
    setPageSize(nextPageSize)
  }

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-fg">近期采购单</p>
        <p className="text-xs text-fg-muted" role="status" aria-live="polite">
          第 {startIndex + 1}–{endIndex} 条，共 {PURCHASE_ORDERS.length} 条
        </p>
      </div>
      <ul className="space-y-2">
        {visibleOrders.map((order) => (
          <li
            key={order.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border bg-bg px-3 py-2"
          >
            <span className="font-mono text-xs font-medium text-fg">{order.id}</span>
            <span className="text-xs text-fg-muted">
              {order.store} · {order.summary}
            </span>
          </li>
        ))}
      </ul>
      <Pagination
        page={currentPage}
        pageSize={pageSize}
        total={PURCHASE_ORDERS.length}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        onChange={handlePageChange}
        className="border-t border-border pt-3"
      />
    </div>
  )
}
