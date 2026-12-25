import { useMemo, useState } from 'react'
import { Badge, DataTable, type Column, type TableSort } from '@non/ui'

interface MenuItem {
  id: number
  name: string
  category: '咖啡' | '冷萃' | '手冲' | '特调'
  price: number
  sold: number
  stock: '充足' | '偏低' | '售罄'
}

const MENU_ITEMS: MenuItem[] = [
  { id: 1, name: '桂花冷萃', category: '冷萃', price: 32, sold: 86, stock: '充足' },
  { id: 2, name: '燕麦拿铁', category: '咖啡', price: 30, sold: 74, stock: '偏低' },
  { id: 3, name: '耶加雪菲手冲', category: '手冲', price: 38, sold: 61, stock: '充足' },
  { id: 4, name: '海盐焦糖拿铁', category: '咖啡', price: 32, sold: 58, stock: '充足' },
  { id: 5, name: '普洱气泡美式', category: '特调', price: 28, sold: 49, stock: '偏低' },
  { id: 6, name: '茉莉澳白', category: '咖啡', price: 34, sold: 45, stock: '充足' },
  { id: 7, name: '橙香冷萃', category: '冷萃', price: 32, sold: 41, stock: '售罄' },
  { id: 8, name: '椰青美式', category: '特调', price: 28, sold: 38, stock: '充足' },
  { id: 9, name: '山茶花拿铁', category: '咖啡', price: 32, sold: 33, stock: '充足' },
  { id: 10, name: '黑巧摩卡', category: '咖啡', price: 34, sold: 29, stock: '偏低' },
  { id: 11, name: '冰滴曼特宁', category: '手冲', price: 36, sold: 24, stock: '充足' },
  { id: 12, name: '生椰抹茶', category: '特调', price: 30, sold: 19, stock: '充足' },
]

const STOCK_VARIANT = {
  充足: 'success',
  偏低: 'warning',
  售罄: 'danger',
} as const

const COLUMNS: Column<MenuItem>[] = [
  {
    key: 'name',
    title: '饮品',
    sortable: true,
    width: 170,
    render: (row) => <span className="font-medium text-fg">{row.name}</span>,
  },
  {
    key: 'category',
    title: '分类',
    sortable: true,
    width: 80,
  },
  {
    key: 'price',
    title: '单价',
    sortable: true,
    width: 80,
    align: 'right',
    render: (row) => `¥${row.price}`,
  },
  {
    key: 'sold',
    title: '本周售出',
    sortable: true,
    width: 100,
    align: 'right',
    render: (row) => `${row.sold} 杯`,
  },
  {
    key: 'stock',
    title: '原料库存',
    width: 100,
    render: (row) => <Badge variant={STOCK_VARIANT[row.stock]}>{row.stock}</Badge>,
  },
]

function getSortValue(item: MenuItem, key: string): string | number {
  if (key === 'price') return item.price
  if (key === 'sold') return item.sold
  if (key === 'category') return item.category
  return item.name
}

export default function DataTableExample() {
  const [sort, setSort] = useState<TableSort>({ key: 'sold', direction: 'desc' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(4)

  const sortedRows = useMemo(() => {
    return [...MENU_ITEMS].sort((left, right) => {
      const leftValue = getSortValue(left, sort.key)
      const rightValue = getSortValue(right, sort.key)
      const comparison =
        typeof leftValue === 'number' && typeof rightValue === 'number'
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue), 'zh-CN')
      return sort.direction === 'asc' ? comparison : -comparison
    })
  }, [sort])

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visibleRows = sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const handleSortChange = (nextSort: TableSort) => {
    setSort(nextSort)
    setPage(1)
  }

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPage)
    setPageSize(nextPageSize)
  }

  return (
    <div className="w-full space-y-3">
      <p className="text-xs text-fg-muted">本例由页面排序并切分数据，DataTable 仅展示当前页。点击表头排序，底部可切换页码与每页条数。</p>
      <DataTable
        columns={COLUMNS}
        data={visibleRows}
        rowKey={(row) => row.id}
        sort={sort}
        onSortChange={handleSortChange}
        minWidth={560}
        pagination={{
          page: currentPage,
          pageSize,
          total: sortedRows.length,
          onChange: handlePageChange,
          pageSizeOptions: [4, 8],
        }}
      />
    </div>
  )
}
