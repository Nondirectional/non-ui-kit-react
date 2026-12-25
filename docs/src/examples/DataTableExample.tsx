import { useState } from 'react'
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
    key: 'revenue',
    title: '本周销售额',
    sortable: true,
    width: 110,
    align: 'right',
    accessor: (row) => row.price * row.sold,
    render: (row) => '¥' + row.price * row.sold,
  },
  {
    key: 'stock',
    title: '原料库存',
    width: 100,
    render: (row) => <Badge variant={STOCK_VARIANT[row.stock]}>{row.stock}</Badge>,
  },
]

// 模拟服务端按销量返回的两页结果，每次仅向受控表格传入一页。
const PAGES = [
  [MENU_ITEMS[0], MENU_ITEMS[1], MENU_ITEMS[2]],
  [MENU_ITEMS[3], MENU_ITEMS[4], MENU_ITEMS[5]],
]
const SALES_COLUMNS = COLUMNS.filter(({ key }) => key === 'name' || key === 'sold')
  .map((column) => ({ ...column, sortable: column.key === 'sold' }))

function ManualExample() {
  const [sort, setSort] = useState<TableSort>({ key: 'sold', direction: 'desc' })
  const [page, setPage] = useState(1)
  const rows = sort.direction === 'desc' ? PAGES[page - 1] : [...PAGES[PAGES.length - page]].reverse()

  return (
    <DataTable
      columns={SALES_COLUMNS}
      data={rows}
      rowKey={(row) => row.id}
      sort={sort}
      onSortChange={(next) => {
        setSort(next)
        setPage(1)
      }}
      pagination={{ page, pageSize: 3, pageSizeOptions: [3], total: 6, onChange: setPage }}
    />
  )
}

export default function DataTableExample() {
  return (
    <div className="w-full space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-fg">本地排序与分页</h3>
        <p className="text-xs text-fg-muted">
          传入全部饮品。点击「本周销售额」，按单价与销量的乘积排序，再翻页查看结果。
        </p>
        <DataTable
          mode="client"
          columns={COLUMNS}
          data={MENU_ITEMS}
          rowKey={(row) => row.id}
          minWidth={670}
          pagination={{ pageSize: 4, pageSizeOptions: [4, 8] }}
        />
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-fg">受控排序与分页</h3>
        <p className="text-xs text-fg-muted">
          模拟服务端返回六款饮品的销量排行。点击「本周售出」或翻页，页面只传入当前页的三条数据。
        </p>
        <ManualExample />
      </section>
    </div>
  )
}
