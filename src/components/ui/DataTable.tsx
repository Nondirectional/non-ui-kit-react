import {
  constructSortFn,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  useTable,
} from '@tanstack/react-table'
import { useState, type ReactNode } from 'react'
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
  /** 列标识，同时作为默认取值键与 React key */
  key: string
  /** 表头文案 */
  title: string
  width?: number | string
  align?: 'left' | 'center' | 'right'
  /** 该列可排序（默认模式需同时传 sort + onSortChange 才生效） */
  sortable?: boolean
  /** 计算原始值，用于本地排序及默认展示；省略时按字面量读取 row[key]。 */
  accessor?: (row: T) => string | number | null | undefined
  /** 自定义展示，排序仍使用原始值。 */
  render?: (row: T) => ReactNode
}

export interface DataTablePagination {
  page: number
  pageSize: number
  total: number
  onChange: (page: number, pageSize: number) => void
  pageSizeOptions?: number[]
}

interface SharedProps<T> {
  columns: Column<T>[]
  data: T[]
  /** 行唯一键 */
  rowKey: (row: T) => string | number
  /** 加载中显示骨架行 */
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  /** 表格最小宽度（宽表横向滚动） */
  minWidth?: number | string
  className?: string
}

interface ResolvedProps<T> extends SharedProps<T> {
  /** 接入分页（不传则不渲染分页条） */
  pagination?: DataTablePagination
  /** 受控排序状态 */
  sort?: TableSort | null
  onSortChange?: (sort: TableSort) => void
}

export interface DataTableProps<T> extends ResolvedProps<T> {
  mode?: 'manual'
}

export interface DataTableClientProps<T> extends SharedProps<T> {
  mode: 'client'
  /** 传入初始每页条数以开启本地分页，省略则展示全部行。 */
  pagination?: {
    pageSize: number
    pageSizeOptions?: number[]
    page?: never
    total?: never
    onChange?: never
  }
  sort?: never
  onSortChange?: never
}

const SKELETON_ROWS = 5
// 引擎要求非空 ID，公开的 key 可以是任意字符串。
const columnId = (key: string) => 'column:' + key
const features = {
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
}
const collator = new Intl.Collator('zh-CN')
const sortFn = constructSortFn({
  sort(left, right) {
    // 混合列按类型分组，避免数字与字符串两两比较时出现循环顺序。
    if (typeof left === 'number' && !Number.isNaN(left)) {
      if (typeof right !== 'number' || Number.isNaN(right)) return -1
      return left === right ? 0 : left < right ? -1 : 1
    }
    if (typeof right === 'number' && !Number.isNaN(right)) return 1
    return collator.compare(String(left ?? ''), String(right ?? ''))
  },
})

function useRows<T>(props: ResolvedProps<T>, client: boolean) {
  const { columns, data, rowKey, sort, pagination, loading } = props
  const definitions = columns.map(({ key, sortable, accessor }) => ({
    sortFn,
    id: columnId(key),
    enableSorting: !!sortable,
    // 保留带点的字面量键，避免 accessorKey 将它解释成嵌套路径。
    accessorFn: ({ item }: { item: T }) =>
      accessor ? accessor(item) : (item as Record<string, unknown>)[key],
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
    manualSorting: !client,
    manualPagination: !client || !pagination,
    autoResetAll: false,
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

function validSize(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

function ClientTable<T>(props: DataTableClientProps<T>) {
  const { pagination, data, columns } = props
  const [sort, setSort] = useState<TableSort | null>(null)
  const initialSize = pagination && validSize(pagination.pageSize) ? pagination.pageSize : 10
  const [paging, setPaging] = useState({ initialSize, pageSize: initialSize, page: 1 })
  const sizes = pagination?.pageSizeOptions ?? [10, 20, 50, 100]
  const options = [...new Set([...sizes, initialSize])].filter(validSize)
  if (!pagination?.pageSizeOptions) options.sort((a, b) => a - b)
  const reset = !pagination || initialSize !== paging.initialSize || !options.includes(paging.pageSize)
  const pageSize = reset ? initialSize : paging.pageSize
  const page = reset ? 1 : Math.min(paging.page, Math.max(1, Math.ceil(data.length / pageSize)))

  // 在本次渲染内修正状态，数据恢复时不会跳回已失效的页码或排序列。
  if (page !== paging.page || pageSize !== paging.pageSize || initialSize !== paging.initialSize) {
    setPaging({ initialSize, pageSize, page })
  }
  if (sort && !columns.some((column) => column.key === sort.key && column.sortable)) {
    setSort(null)
  }

  return (
    <TableView
      {...props}
      client
      sort={sort}
      onSortChange={(next) => {
        setSort(next)
        setPaging({ initialSize, pageSize, page: 1 })
      }}
      pagination={pagination && {
        page,
        pageSize,
        total: data.length,
        pageSizeOptions: options,
        onChange: (next, size) => setPaging({ initialSize, pageSize: size, page: next }),
      }}
    />
  )
}

/** 默认按原序展示传入行。mode="client" 接收完整数据，先排序再分页。 */
export function DataTable<T>(props: DataTableProps<T> | DataTableClientProps<T>) {
  return props.mode === 'client' ? <ClientTable {...props} /> : <TableView {...props} client={false} />
}

function TableView<T>(props: ResolvedProps<T> & { client: boolean }) {
  const rows = useRows(props, props.client)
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
