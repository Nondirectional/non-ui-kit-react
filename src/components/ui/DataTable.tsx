import { rowPaginationFeature, rowSortingFeature, useTable } from '@tanstack/react-table'
import type { ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableSort,
} from './Table'
import { Pagination } from './Pagination'
import { EmptyState } from './EmptyState'

export interface Column<T> {
  /** 列标识，同时作为默认取值键（无 render 时读 row[key]）与 React key */
  key: string
  /** 表头文案 */
  title: string
  width?: number | string
  align?: 'left' | 'center' | 'right'
  /** 该列可排序（需同时传 sort + onSortChange 才生效） */
  sortable?: boolean
  /** 自定义单元格渲染；缺省读 row[key] */
  render?: (row: T) => ReactNode
}

export interface DataTablePagination {
  page: number
  pageSize: number
  total: number
  onChange: (page: number, pageSize: number) => void
  pageSizeOptions?: number[]
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  /** 行唯一键 */
  rowKey: (row: T) => string | number
  /** 加载中显示骨架行 */
  loading?: boolean
  /** 接入分页（不传则不渲染分页条） */
  pagination?: DataTablePagination
  /** 受控排序状态 */
  sort?: TableSort | null
  onSortChange?: (sort: TableSort) => void
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  /** 表格最小宽度（宽表横向滚动） */
  minWidth?: number | string
  className?: string
}

const SKELETON_ROWS = 5
// 引擎要求非空 ID，公开的 key 可以是任意字符串。
const columnId = (key: string) => 'column:' + key
const features = { rowSortingFeature, rowPaginationFeature }

// 只注册状态特性，不加载本地排序或分页行模型。交互由 TableHead 和 Pagination 上报。
function useControlledRows<T>({ columns, data, rowKey, sort, pagination, loading }: DataTableProps<T>) {
  const definitions = columns.map(({ key, sortable }) => ({
    id: columnId(key),
    enableSorting: !!sortable,
    // 保留带点的字面量键，避免 accessorKey 将它解释成嵌套路径。
    accessorFn: ({ item }: { item: T }) => (item as Record<string, unknown>)[key],
  }))
  // v9 要求对象行。每次渲染重新包装，兼容基本类型和复用数组引用的调用方。
  const rows = loading ? [] : data.map((item) => {
    const key = rowKey(item)
    return { item, id: typeof key + ':' + key }
  })

  const table = useTable({
    features,
    columns: definitions,
    data: rows,
    getRowId: (row) => row.id,
    manualSorting: true,
    manualPagination: true,
    rowCount: pagination?.total ?? data.length,
    state: {
      sorting: sort ? [{ id: columnId(sort.key), desc: sort.direction === 'desc' }] : [],
      pagination: {
        pageIndex: (pagination?.page ?? 1) - 1,
        pageSize: pagination?.pageSize ?? Math.max(1, data.length),
      },
    },
  }, () => null)
  return table.getRowModel().rows
}

/**
 * 数据表格组装件：泛型列配置 + 骨架屏 loading + 空态 + 受控排序 + 分页，
 * 建在 Table / Pagination / EmptyState 之上。只做组装、不持有数据——排序重排
 * 与分页取数均由消费方依据 sort / onSortChange / pagination.onChange 完成。
 * 纯展示组件，颜色全走语义 token，明暗免分支。
 */
export function DataTable<T>(props: DataTableProps<T>) {
  const rows = useControlledRows(props)
  const {
    columns,
    loading = false,
    pagination,
    sort,
    onSortChange,
    emptyTitle = '暂无数据',
    emptyDescription,
    emptyAction,
    minWidth,
    className,
  } = props
  return (
    <div className={className ? `space-y-3 ${className}` : 'space-y-3'}>
      <Table sort={sort} onSortChange={onSortChange} style={{ minWidth }}>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead
                key={column.key}
                sortKey={column.sortable ? column.key : undefined}
                style={{ width: column.width, textAlign: column.align ?? 'left' }}
              >
                {column.title}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading &&
            Array.from({ length: SKELETON_ROWS }).map((_, index) => (
              <TableRow key={`skeleton-${index}`}>
                {columns.map((column) => (
                  <TableCell key={column.key}>
                    <span className="block h-4 w-full max-w-24 animate-pulse rounded-sm bg-surface-hover" />
                  </TableCell>
                ))}
              </TableRow>
            ))}

          {!loading && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length}>
                <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
              </TableCell>
            </TableRow>
          )}

          {!loading &&
            rows.map((row) => (
              <TableRow key={row.id}>
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    style={{ textAlign: column.align ?? 'left' }}
                    className={column.align === 'right' ? 'tabular-nums' : undefined}
                  >
                    {column.render
                      ? column.render(row.original.item)
                      : String(row.getValue(columnId(column.key)) ?? '')}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>

      {pagination && (
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onChange={pagination.onChange}
          pageSizeOptions={pagination.pageSizeOptions}
        />
      )}
    </div>
  )
}
