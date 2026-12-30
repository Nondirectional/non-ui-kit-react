import { createContext, forwardRef, useContext } from 'react'
import type { CSSProperties, HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { IconChevronDown } from '../../icons'
import { cn } from '../../cn'

/** 受控排序状态：key 对应 TableHead 的 sortKey；null 表示当前无排序 */
export interface TableSort {
  key: string
  direction: 'asc' | 'desc'
}

interface TableContextValue {
  sort: TableSort | null | undefined
  onSortChange: ((next: TableSort) => void) | undefined
}

/** sort === undefined 表示消费方未接受控排序，TableHead 据此退化为纯文本表头 */
const TableContext = createContext<TableContextValue>({ sort: undefined, onSortChange: undefined })

interface TableProps extends HTMLAttributes<HTMLTableElement> {
  /** 受控排序状态（与 onSortChange 成对传入；不传则所有 sortKey 表头渲染为纯文本） */
  sort?: TableSort | null
  /** 点击可排序表头回调：同列翻转方向，新列用该列 initialDirection（默认降序） */
  onSortChange?: (next: TableSort) => void
}

/**
 * 语义表格（原生 table 封装，排行表/明细表统一配方，归拢自消费方 7 处
 * 散装 <table> 的公共形态）。排序只做受控状态交互——数据重排由消费方
 * 依据 sort 完成，组件不持有数据。
 *
 * 外层自带横向滚动容器。DataTable 通过内部 TableFrame 复用同一个滚动祖先。
 */
export const Table = forwardRef<HTMLTableElement, TableProps>(function Table(props, ref) {
  return <TableFrame {...props} ref={ref} />
})

/** 仅供组装组件使用，不从包入口导出。 */
export const TableFrame = forwardRef<HTMLTableElement, TableProps & { viewportStyle?: CSSProperties }>(
  function TableFrame({ sort, onSortChange, className, viewportStyle, ...rest }, ref) {
    return (
      <div className="w-full overflow-x-auto bg-surface shadow-card" style={viewportStyle}>
        <TableContext.Provider value={{ sort, onSortChange }}>
          <table ref={ref} className={cn('w-full border-collapse text-sm', className)} {...rest} />
        </TableContext.Provider>
      </div>
    )
  },
)

export const TableHeader = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(function TableHeader({ ...rest }, ref) {
  return <thead ref={ref} {...rest} />
})

export const TableBody = forwardRef<HTMLTableSectionElement, HTMLAttributes<HTMLTableSectionElement>>(
  function TableBody({ ...rest }, ref) {
    return <tbody ref={ref} {...rest} />
  },
)

/** 数据行：底分割线（末行去掉）+ hover 换底；整行置灰等行态由消费方追加 opacity 类 */
export const TableRow = forwardRef<HTMLTableRowElement, HTMLAttributes<HTMLTableRowElement>>(
  function TableRow({ className, ...rest }, ref) {
    return (
      <tr
        ref={ref}
        className={cn(
          'border-b border-border last:border-b-0 transition-colors hover:bg-surface-hover',
          className,
        )}
        {...rest}
      />
    )
  },
)

interface TableHeadProps extends ThHTMLAttributes<HTMLTableCellElement> {
  /** 声明该列可排序（Table 需同时传 sort + onSortChange 才生效） */
  sortKey?: string
  /** 非激活列首次点击的起始方向，默认 desc（排行场景数值降序优先；文本列可传 asc） */
  initialDirection?: 'asc' | 'desc'
}

/**
 * 消费方 className 已含 text-align 工具类时，基类 text-start 让位的守卫。
 * cn 无 tailwind-merge：同名 text-* 工具类共存时胜者由 v4 输出 CSS 顺序决定
 * （text-start 排在 text-right 之后，直接叠加会反杀操作列右对齐），
 * 元素上必须只落一条对齐类。
 */
const TEXT_ALIGN_RE = /(?:^|\s)text-(?:start|end|left|right|center|justify)(?=\s|$)/

/**
 * 表头单元格：thead 底分割线由本元素承担（tbody 行线在 TableRow）。
 * 基类默认 text-start：th 的浏览器 UA 默认是 text-align: center（td 是 start，
 * Chrome/Firefox 实测；Tailwind preflight 不重置），不显式覆盖会导致表头居中、
 * 单元格左对齐的错位。消费方追加 text-right 等对齐类时基类让位（TEXT_ALIGN_RE
 * 守卫），保证元素上只有一条对齐类、胜者与 CSS 输出顺序无关。
 * 可排序时内部渲染 button：激活列 text-fg + 方向 chevron（升序 rotate-180），
 * 非激活列 chevron opacity-0 占位避免列宽跳动；th 上维护 aria-sort。
 */
export const TableHead = forwardRef<HTMLTableCellElement, TableHeadProps>(function TableHead(
  { sortKey, initialDirection = 'desc', className, children, ...rest },
  ref,
) {
  const { sort, onSortChange } = useContext(TableContext)
  const sortable = sortKey !== undefined && sort !== undefined && onSortChange !== undefined
  const active = sortable && sort !== null && sort.key === sortKey
  const ariaSort = active ? (sort!.direction === 'asc' ? 'ascending' : 'descending') : undefined

  const handleClick = () => {
    if (!sortable || sortKey === undefined || onSortChange === undefined) return
    onSortChange(
      active
        ? { key: sortKey, direction: sort!.direction === 'asc' ? 'desc' : 'asc' }
        : { key: sortKey, direction: initialDirection },
    )
  }

  return (
    <th
      ref={ref}
      aria-sort={ariaSort}
      className={cn(
        !TEXT_ALIGN_RE.test(className ?? '') && 'text-start',
        'border-b border-border px-3 py-2 text-xs font-medium text-fg-muted',
        className,
      )}
      {...rest}
    >
      {sortable ? (
        <button
          type="button"
          onClick={handleClick}
          className={cn(
            'inline-flex items-center gap-1 rounded-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
            active ? 'text-fg' : 'text-fg-muted hover:text-fg',
          )}
        >
          {children}
          <IconChevronDown
            size={12}
            className={cn(
              'transition-transform',
              active ? 'opacity-100' : 'opacity-0',
              active && sort!.direction === 'asc' && 'rotate-180',
            )}
          />
        </button>
      ) : (
        children
      )}
    </th>
  )
})

/** 数据单元格：对齐方式（text-right / tabular-nums / font-mono 等）由消费方按列追加 */
export const TableCell = forwardRef<HTMLTableCellElement, TdHTMLAttributes<HTMLTableCellElement>>(
  function TableCell({ className, ...rest }, ref) {
    return <td ref={ref} className={cn('px-3 py-2', className)} {...rest} />
  },
)
