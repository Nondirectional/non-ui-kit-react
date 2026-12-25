import {
  columnFilteringFeature,
  constructSortFn,
  createFilteredRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  useTable,
} from '@tanstack/react-table'
import { Fragment, useId, useState, type ReactNode } from 'react'
import {
  TableFrame,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableSort,
} from './Table'
import { IconChevronRight } from '../../icons'
import { ColumnSettings, minimumColumnWidth, useColumnPreferences } from './DataTableColumns'
import { useTableLayout, type LayoutProps } from './DataTableLayout'
import { Pagination } from './Pagination'
import { Button } from './Button'
import { Checkbox } from './Checkbox'
import { useFilters, useVisibleColumns, type FilterProps } from './DataTableControls'
import { EmptyState } from './EmptyState'

export interface Column<T> {
  /** 列标识，同时作为默认取值键与 React key */
  key: string
  /** 表头文案 */
  title: string
  width?: number | string
  /** 列设置中的最小像素宽度，默认 64，至少 40。 */
  minWidth?: number
  /** 在可见列中按侧分组，按实测宽度固定。 */
  fixed?: 'left' | 'right'
  align?: 'left' | 'center' | 'right'
  /** 该列可排序（默认模式需同时传 sort + onSortChange 才生效） */
  sortable?: boolean
  /** 工具栏显示该列的文本筛选输入框。 */
  filterable?: boolean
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

type RowKey = string | number

export interface DataTableRowSelection<T> {
  /** 传入时由外部持有选择，包含未加载页的 ID。 */
  selectedKeys?: readonly RowKey[]
  defaultSelectedKeys?: readonly RowKey[]
  onChange?: (keys: RowKey[]) => void
  /** 禁止单行和本页全选切换该行，不改写外部已有选择。 */
  isRowDisabled?: (row: T) => boolean
  /** 复选框的无障碍名称，默认包含行 ID。 */
  getRowLabel?: (row: T) => string
  /** 批量操作接收全部已选 ID，不自动清空。 */
  actions?: readonly { label: string; onClick: (keys: RowKey[]) => void }[]
}

export interface DataTableToolbarContext {
  selectedKeys: readonly RowKey[]
  clearSelection: () => void
}

interface SharedProps<T> extends FilterProps<T>, LayoutProps<T> {
  data: T[]
  /** 行唯一键 */
  rowKey: (row: T) => RowKey
  /** 传 true 启用默认多选，或传配置对象。 */
  rowSelection?: boolean | DataTableRowSelection<T>
  toolbar?: (context: DataTableToolbarContext) => ReactNode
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
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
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

type FilterState = ReturnType<typeof useFilters>

function useRows<T>(props: ResolvedProps<T>, client: boolean, filters: FilterState) {
  const { columns, data, rowKey, sort, pagination, loading } = props
  const definitions = columns.map(({ key, sortable, accessor }) => ({
    sortFn,
    filterFn: filterFn_includesString,
    id: columnId(key),
    enableSorting: !!sortable,
    // 保留带点的字面量键，避免 accessorKey 将它解释成嵌套路径。
    accessorFn: ({ item }: { item: T }) =>
      accessor ? accessor(item) : (item as Record<string, unknown>)[key],
  }))
  // v9 要求对象行。每次渲染重新包装，兼容基本类型和复用数组引用的调用方。
  const rows = loading ? [] : data.map((item) => {
    const key = rowKey(item)
    return { item, key, id: typeof key + ':' + key }
  })

  const table = useTable({
    features,
    columns: definitions,
    data: rows,
    getRowId: (row) => row.id,
    manualFiltering: !client,
    globalFilterFn: filterFn_includesString,
    getColumnCanGlobalFilter: () => true,
    manualSorting: !client,
    manualPagination: !client || !pagination,
    autoResetAll: false,
    rowCount: pagination?.total ?? data.length,
    state: {
      globalFilter: filters.search,
      columnFilters: filters.entries.map(([key, value]) => ({ id: columnId(key), value })),
      sorting: sort ? [{ id: columnId(sort.key), desc: sort.direction === 'desc' }] : [],
      pagination: {
        pageIndex: (pagination?.page ?? 1) - 1,
        pageSize: pagination?.pageSize ?? Math.max(1, data.length),
      },
    },
  }, () => null)
  return {
    rows: table.getRowModel().rows,
    total: client && filters.active ? table.getFilteredRowModel().rows.length : data.length,
  }
}

function validSize(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

function ClientTable<T>(props: DataTableClientProps<T>) {
  const { pagination, data, columns } = props
  const filters = useFilters(props, true)
  const filterKey = JSON.stringify([filters.search, filters.entries])
  const [sort, setSort] = useState<TableSort | null>(null)
  const initialSize = pagination && validSize(pagination.pageSize) ? pagination.pageSize : 10
  const [paging, setPaging] = useState({ initialSize, filterKey, pageSize: initialSize, page: 1 })
  const sizes = pagination?.pageSizeOptions ?? [10, 20, 50, 100]
  const options = [...new Set([...sizes, initialSize])].filter(validSize)
  if (!pagination?.pageSizeOptions) options.sort((a, b) => a - b)
  const reset = !pagination || initialSize !== paging.initialSize || !options.includes(paging.pageSize)
  const pageSize = reset ? initialSize : paging.pageSize
  const page = reset || filterKey !== paging.filterKey ? 1 : paging.page
  const resolved: ResolvedProps<T> = {
    ...props,
    sort,
    onSortChange: (next) => {
      setSort(next)
      setPaging({ initialSize, filterKey, pageSize, page: 1 })
    },
    pagination: pagination && {
      page,
      pageSize,
      total: data.length,
      pageSizeOptions: options,
      onChange: (next, size) => setPaging({ initialSize, filterKey, pageSize: size, page: next }),
    },
  }
  const { rows, total } = useRows(resolved, true, filters)
  // 加载时行模型为空，暂不展示未知的筛选总数，也不据此重置页码。
  const pendingTotal = props.loading && filters.active
  const validPage = pendingTotal ? page : Math.min(page, Math.max(1, Math.ceil(total / pageSize)))
  // 过滤后的总数决定有效末页。在本次渲染提交前修正，避免闪现空页。
  if (
    validPage !== paging.page ||
    pageSize !== paging.pageSize ||
    initialSize !== paging.initialSize ||
    filterKey !== paging.filterKey
  ) {
    setPaging({ initialSize, filterKey, pageSize, page: validPage })
  }
  if (sort && !columns.some((column) => column.key === sort.key && column.sortable)) {
    setSort(null)
  }

  return (
    <TableView
      {...resolved}
      pagination={pendingTotal ? undefined : resolved.pagination && { ...resolved.pagination, total }}
      rows={rows}
      conditions={filters}
    />
  )
}

function ManualTable<T>(props: DataTableProps<T>) {
  const filters = useFilters(props, false)
  const { rows } = useRows(props, false, filters)
  return <TableView {...props} rows={rows} conditions={filters} />
}

/** 默认按原序展示传入行。mode="client" 接收完整数据，先过滤，再排序和分页。 */
export function DataTable<T>(props: DataTableProps<T> | DataTableClientProps<T>) {
  return props.mode === 'client' ? <ClientTable {...props} /> : <ManualTable {...props} />
}

// 使用原始键保存完整选择。当前页模型只决定本页可切换的范围。
function useRowSelection<T>(
  config: SharedProps<T>['rowSelection'],
  rows: ReturnType<typeof useRows<T>>['rows'],
) {
  const options = typeof config === 'object' ? config : undefined
  const [internal, setInternal] = useState(() => new Set(options?.defaultSelectedKeys))
  const selected = options?.selectedKeys === undefined ? internal : new Set(options.selectedKeys)
  const pageKeys = new Set<RowKey>()
  if (config) {
    for (const { original } of rows) {
      if (!options?.isRowDisabled?.(original.item)) pageKeys.add(original.key)
    }
  }
  let count = 0
  for (const key of pageKeys) if (selected.has(key)) count++

  function update(next: Set<RowKey>) {
    if (options?.selectedKeys === undefined) setInternal(next)
    options?.onChange?.([...next])
  }

  function toggle(keys: Iterable<RowKey>, checked: boolean) {
    const next = new Set(selected)
    for (const key of keys) {
      if (checked) next.add(key)
      else next.delete(key)
    }
    update(next)
  }

  const pageChecked: boolean | 'indeterminate' =
    count === 0 ? false : count === pageKeys.size ? true : 'indeterminate'

  return {
    options,
    selected,
    pageKeys,
    pageChecked,
    toggle,
    clearSelection: () => {
      if (config && selected.size) update(new Set())
    },
  }
}

function TableView<T>(props: ResolvedProps<T> & {
  rows: ReturnType<typeof useRows<T>>['rows']
  conditions: FilterState
}) {
  const { rows, conditions } = props
  const settings = useColumnPreferences(props.columns, props.columnSettings, props.columnStorageKey)
  const { visible, menu } = useVisibleColumns(
    settings.columns, props.columnVisibility, settings.hidden, settings.setHidden,
  )
  const layout = useTableLayout(visible, !!props.rowSelection, props, settings.widths)
  const { columns, selector, span, prefix, cellStyle } = layout
  const sized = columns.some((column) => settings.widths.has(column.key))
  function columnWidth(column: Column<T>) {
    if (!sized) return column.width
    return settings.widths.get(column.key) ??
      Math.max(minimumColumnWidth(column), typeof column.width === 'number' ? column.width : 150)
  }
  const tableWidth = sized ? Number(!!props.rowSelection) * 40 + Number(!!props.renderExpandedRow) * 48 +
    columns.reduce((sum, column) => sum + Number(columnWidth(column)), 0) : undefined
  // 表格最小宽度超过各列总和时，由另一列吸收剩余空间。
  const flexible = sized && props.minWidth
    ? columns.find((c) => !c.fixed && c.key !== settings.adjusted) ??
      columns.find((c) => c.key !== settings.adjusted)
    : undefined
  const [expanded, setExpanded] = useState(() => new Set<string>())
  const tableId = useId()
  const expandIndex = Number(!!props.rowSelection)
  function toggleDetail(id: string) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const selection = useRowSelection(props.rowSelection, rows)
  const { options, selected, pageKeys, pageChecked, toggle, clearSelection } = selection
  const actions = options?.actions ?? []
  const toolbar = props.toolbar?.({ selectedKeys: props.rowSelection ? [...selected] : [], clearSelection })
  const {
    loading = false,
    pagination,
    sort,
    onSortChange,
    emptyTitle = conditions.active ? '无匹配数据' : '暂无数据',
    emptyDescription,
    emptyAction,
    minWidth,
    className,
  } = props
  return (
    <div className={className ? `space-y-3 ${className}` : 'space-y-3'}>
      {(conditions.controls || props.columnSettings || menu || selector || toolbar != null || actions.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {conditions.controls}
          {menu}
          {selector}
          {props.columnSettings && (
            <ColumnSettings columns={columns} settings={settings} sizes={layout.cells.slice(prefix)} />
          )}
          {toolbar}
          {actions.map((action) => (
            <Button
              key={action.label}
              type="button"
              size="sm"
              disabled={loading || !selected.size}
              onClick={() => action.onClick([...selected])}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
      <TableFrame
        ref={layout.ref}
        onFocusCapture={layout.revealFocus}
        viewportStyle={layout.viewportStyle}
        sort={sort}
        onSortChange={onSortChange}
        style={{
          minWidth,
          width: tableWidth,
          tableLayout: sized ? 'fixed' : undefined,
          overflowWrap: sized ? 'anywhere' : undefined,
        }}
      >
        <TableHeader>
          <TableRow>
            {props.rowSelection && (
              <TableHead style={{ ...cellStyle(0, true), width: 40 }}>
                <Checkbox
                  aria-label="全选本页可选行"
                  checked={pageChecked}
                  disabled={!pageKeys.size}
                  onCheckedChange={(checked) => toggle(pageKeys, checked === true)}
                />
              </TableHead>
            )}
            {props.renderExpandedRow && (
              <TableHead style={{ ...cellStyle(expandIndex, true), width: 48 }}>
                <span className="sr-only">详情</span>
              </TableHead>
            )}
            {columns.map((column, index) => (
              <TableHead
                key={column.key}
                sortKey={column.sortable ? column.key : undefined}
                style={{
                  ...cellStyle(prefix + index, true),
                  width: column === flexible ? undefined : columnWidth(column),
                  minWidth: props.columnSettings ? minimumColumnWidth(column) : column.minWidth,
                  textAlign: column.align ?? 'left',
                }}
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
                {props.rowSelection && <TableCell style={cellStyle(0)} />}
                {props.renderExpandedRow && <TableCell style={cellStyle(expandIndex)} />}
                {columns.map((column, index) => (
                  <TableCell key={column.key} style={cellStyle(prefix + index)}>
                    <span className="block h-4 w-full max-w-24 animate-pulse rounded-sm bg-surface-hover" />
                  </TableCell>
                ))}
              </TableRow>
            ))}

          {!loading && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={span}>
                <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
              </TableCell>
            </TableRow>
          )}

          {!loading &&
            rows.map((row, rowIndex) => {
              const open = expanded.has(row.id)
              const detailId = tableId + '-detail-' + rowIndex
              return (
                <Fragment key={row.id}>
                  <TableRow>
                    {props.rowSelection && (
                      <TableCell style={cellStyle(0)}>
                        <Checkbox
                          aria-label={options?.getRowLabel?.(row.original.item) ?? '选择行 ' + row.original.key}
                          checked={selected.has(row.original.key)}
                          disabled={!pageKeys.has(row.original.key)}
                          onCheckedChange={(checked) => toggle([row.original.key], checked === true)}
                        />
                      </TableCell>
                    )}
                    {props.renderExpandedRow && (
                      <TableCell style={cellStyle(expandIndex)}>
                        <button
                          type="button"
                          className="flex size-6 items-center justify-center rounded-sm text-fg-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                          aria-label={'行 ' + row.original.key + ' 的详情'}
                          aria-expanded={open}
                          aria-controls={open ? detailId : undefined}
                          onClick={() => toggleDetail(row.id)}
                        >
                          <IconChevronRight className={open ? 'rotate-90' : undefined} />
                        </button>
                      </TableCell>
                    )}
                    {columns.map((column, index) => (
                      <TableCell
                        key={column.key}
                        style={{ ...cellStyle(prefix + index), textAlign: column.align ?? 'left' }}
                        className={column.align === 'right' ? 'tabular-nums' : undefined}
                      >
                        {column.render
                          ? column.render(row.original.item)
                          : String(row.getValue(columnId(column.key)) ?? '')}
                      </TableCell>
                    ))}
                  </TableRow>
                  {open && props.renderExpandedRow && (
                    <TableRow id={detailId}>
                      <TableCell colSpan={span} style={{ padding: 0 }}>
                        <div
                          className="sticky left-0 bg-surface-hover px-3 py-3"
                          style={{ width: layout.width || undefined }}
                        >
                          {props.renderExpandedRow(row.original.item)}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              )
            })}
        </TableBody>
      </TableFrame>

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
