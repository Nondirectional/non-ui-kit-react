import { useMemo, useState } from 'react'
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableSort,
} from '@non/ui'

type StockStatus = '充足' | '偏低' | '售罄'

interface InventoryItem {
  id: number
  name: string
  category: '咖啡' | '冷萃' | '手冲' | '特调'
  stock: number
  status: StockStatus
}

const INVENTORY_ITEMS: InventoryItem[] = [
  { id: 1, name: '桂花冷萃', category: '冷萃', stock: 42, status: '充足' },
  { id: 2, name: '燕麦拿铁', category: '咖啡', stock: 18, status: '充足' },
  { id: 3, name: '耶加雪菲手冲', category: '手冲', stock: 7, status: '偏低' },
  { id: 4, name: '海盐焦糖拿铁', category: '咖啡', stock: 3, status: '偏低' },
  { id: 5, name: '普洱气泡美式', category: '特调', stock: 25, status: '充足' },
  { id: 6, name: '橙香冷萃', category: '冷萃', stock: 0, status: '售罄' },
]

const STATUS_VARIANT = {
  充足: 'success',
  偏低: 'warning',
  售罄: 'danger',
} as const

const SORT_LABELS: Record<string, string> = {
  name: '商品',
  category: '分类',
  stock: '库存',
}

function compareItems(left: InventoryItem, right: InventoryItem, sort: TableSort) {
  if (sort.key === 'stock') {
    const difference = left.stock - right.stock
    return sort.direction === 'asc' ? difference : -difference
  }

  const leftValue = sort.key === 'category' ? left.category : left.name
  const rightValue = sort.key === 'category' ? right.category : right.name
  const comparison = leftValue.localeCompare(rightValue, 'zh-CN')
  return sort.direction === 'asc' ? comparison : -comparison
}

export default function TableExample() {
  const [sort, setSort] = useState<TableSort>({ key: 'stock', direction: 'desc' })
  const sortedItems = useMemo(
    () => [...INVENTORY_ITEMS].sort((left, right) => compareItems(left, right, sort)),
    [sort],
  )
  const sortLabel = SORT_LABELS[sort.key] ?? sort.key
  const directionLabel = sort.direction === 'asc' ? '升序' : '降序'

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="rounded-md border border-border bg-bg">
        <Table
          sort={sort}
          onSortChange={setSort}
          aria-label="门店商品库存"
          className="min-w-[27rem]"
        >
          <TableHeader>
            <TableRow>
              <TableHead sortKey="name" initialDirection="asc">
                商品
              </TableHead>
              <TableHead sortKey="category" initialDirection="asc">
                分类
              </TableHead>
              <TableHead sortKey="stock" initialDirection="desc" className="text-right">
                库存
              </TableHead>
              <TableHead className="text-right">状态</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium text-fg">{item.name}</TableCell>
                <TableCell className="text-fg-muted">{item.category}</TableCell>
                <TableCell className="text-right tabular-nums text-fg">{item.stock}</TableCell>
                <TableCell className="text-right">
                  <Badge variant={STATUS_VARIANT[item.status]}>{item.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-fg-muted" role="status" aria-live="polite">
        当前排序：{sortLabel} · {directionLabel}。点击表头切换，窄屏可在表格内左右滑动。
      </p>
    </div>
  )
}
