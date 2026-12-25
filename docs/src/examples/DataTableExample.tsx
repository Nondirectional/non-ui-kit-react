import { useState } from 'react'
import {
  Badge,
  Button,
  DataTable,
  type Column,
  type DataTableFilters,
  type DataTableToolbarContext,
  type TableSort,
} from '@non/ui'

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
    fixed: 'left',
    width: '17%',
    minWidth: 120,
    render: (row) => <span className="font-medium text-fg">{row.name}</span>,
  },
  {
    key: 'category',
    title: '分类',
    fixed: 'left',
    filterable: true,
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
    fixed: 'right',
    width: 100,
    render: (row) => <Badge variant={STOCK_VARIANT[row.stock]}>{row.stock}</Badge>,
  },
]

// 在示例中模拟服务端按条件查询、排序和分页。真实项目可替换为接口请求。
function querySales(filters: DataTableFilters, sort: TableSort, page: number) {
  const query = filters.search.trim()
  const matches = MENU_ITEMS.slice(0, 6).filter((row) =>
    row.name.includes(query) || String(row.sold).includes(query),
  )
  if (sort.direction === 'asc') matches.reverse()
  return { rows: matches.slice((page - 1) * 3, page * 3), total: matches.length }
}

const SALES_COLUMNS = COLUMNS.filter(({ key }) => key === 'name' || key === 'sold')
  .map((column) => ({ ...column, sortable: column.key === 'sold' }))

function SelectionToolbar({ selectedKeys, clearSelection }: DataTableToolbarContext) {
  return (
    <>
      <span role="status" className="text-xs text-fg-muted">已选 {selectedKeys.length} 项</span>
      <Button type="button" size="sm" disabled={!selectedKeys.length} onClick={clearSelection}>
        清空选择
      </Button>
    </>
  )
}

function ManualExample() {
  const [keys, setKeys] = useState<(string | number)[]>([])
  const [sort, setSort] = useState<TableSort>({ key: 'sold', direction: 'desc' })
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<DataTableFilters>({ search: '', columns: {} })
  const { rows, total } = querySales(filters, sort, page)

  return (
    <DataTable
      columns={SALES_COLUMNS}
      searchable
      filters={filters}
      onFiltersChange={(next) => {
        setFilters(next)
        setPage(1)
      }}
      data={rows}
      rowKey={(row) => row.id}
      rowSelection={{
        selectedKeys: keys,
        onChange: setKeys,
        getRowLabel: (row) => '选择排行中的' + row.name,
      }}
      toolbar={SelectionToolbar}
      sort={sort}
      onSortChange={(next) => {
        setSort(next)
        setPage(1)
      }}
      pagination={{ page, pageSize: 3, pageSizeOptions: [3], total, onChange: setPage }}
    />
  )
}

const REPORT_COLUMNS: Column<MenuItem>[] = [
  { key: 'name', title: '饮品', headerPath: ['商品'], fixed: 'left', width: 160 },
  { key: 'category', title: '分类', headerPath: ['商品'], sortable: true },
  { key: 'price', title: '单价', headerPath: ['本周', '定价'], sortable: true },
  {
    key: 'sold', title: '销量', headerPath: ['本周', '成交'], sortable: true,
    aggregate: (items) => items.reduce((sum, row) => sum + row.sold, 0) + ' 杯',
  },
  {
    key: 'revenue', title: '销售额', headerPath: ['本周', '成交'], sortable: true,
    accessor: (row) => row.price * row.sold,
    aggregate: (items) => '¥' + items.reduce((sum, row) => sum + row.price * row.sold, 0),
  },
]

interface SalesNode {
  id: string
  name: string
  sold: number
  children?: SalesNode[]
}

const TREE: SalesNode[] = ['咖啡', '冷萃'].map((category) => {
  const children = MENU_ITEMS.filter((item) => item.category === category)
    .map((item) => ({ id: String(item.id), name: item.name, sold: item.sold }))
  return { id: category, name: category, sold: children.reduce((sum, row) => sum + row.sold, 0), children }
})

function InventoryExample() {
  const [items, setItems] = useState(() => Array.from({ length: 10_000 }, (_, index) => ({
    id: index + 1,
    name: MENU_ITEMS[index % MENU_ITEMS.length].name,
    quantity: index % 100,
  })))
  const [fail, setFail] = useState(false)
  const [virtual, setVirtual] = useState(true)

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium text-fg">一万行库存与单元格编辑</h3>
      <p className="text-xs text-fg-muted">
        编辑库存后滚出视口再返回，草稿会保留。Enter 保存，Escape 取消。可模拟一次保存失败后重试。
        关闭虚拟滚动时仅展示前 30 行，避免同时挂载一万个编辑入口。
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" aria-pressed={virtual} onClick={() => setVirtual(!virtual)}>
          {virtual ? '关闭虚拟滚动' : '开启虚拟滚动'}
        </Button>
        <Button type="button" size="sm" aria-pressed={fail} onClick={() => setFail(!fail)}>
          {fail ? '取消模拟失败' : '模拟下次保存失败'}
        </Button>
      </div>
      <DataTable
        mode="client"
        data={virtual ? items : items.slice(0, 30)}
        rowKey={(row) => row.id}
        stickyHeader
        maxHeight={320}
        minWidth={680}
        virtual={virtual && { estimateSize: 45, overscan: 5 }}
        columnSettings
        columnVisibility
        columns={[
          { key: 'id', title: '批次', fixed: 'left', width: 96, sortable: true },
          { key: 'name', title: '饮品', width: 210 },
          {
            key: 'quantity', title: '库存', sortable: true,
            edit: {
              validate: (value) => /^\d{1,6}$/.test(value) ? undefined : '请输入 0 到 999999 的整数',
              onCommit: async (value, row) => {
                if (fail) {
                  setFail(false)
                  throw new Error('保存失败，请重试')
                }
                setItems((current) => current.map((item) =>
                  item.id === row.id ? { ...item, quantity: Number(value) } : item))
              },
            },
          },
        ]}
        renderExpandedRow={(row) => (
          <p>第 {row.id} 批 {row.name} 当前库存为 {row.quantity} 件。核对盘点结果后再保存库存变更。</p>
        )}
      />
    </section>
  )
}

export default function DataTableExample() {
  const [list, setList] = useState('')
  return (
    <div className="w-full space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-fg">本地排序与分页</h3>
        <p className="text-xs text-fg-muted">
          横向滚动查看固定列，纵向滚动时表头保留在顶部。切换密度或展开饮品查看销售明细。窄屏会减少固定列。
          打开列设置，拖动滑块或用方向键调宽，在同一固定分组内左右移动列。刷新后保留列宽、顺序与显隐，可一键重置。
        </p>
        <DataTable
          mode="client"
          searchable
          columnVisibility
          columnSettings
          columnStorageKey="docs-drinks"
          columns={COLUMNS}
          data={MENU_ITEMS}
          rowKey={(row) => row.id}
          minWidth={920}
          maxHeight={168}
          stickyHeader
          densitySelector
          renderExpandedRow={(row) => (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <strong className="font-medium text-fg">{row.name}</strong>
              <span className="text-fg-muted">
                本周销售额 ¥{row.price * row.sold}（¥{row.price} × {row.sold} 杯）
              </span>
              <Badge variant={STOCK_VARIANT[row.stock]}>{row.stock}</Badge>
            </div>
          )}
          rowSelection={{
            getRowLabel: (row) => '选择' + row.name,
            isRowDisabled: (row) => row.stock === '售罄',
            actions: [{
              label: '生成清单',
              onClick: (keys) => {
                const names = MENU_ITEMS.filter((item) => keys.includes(item.id)).map((item) => item.name)
                setList(names.join('、'))
              },
            }],
          }}
          toolbar={SelectionToolbar}
          pagination={{ pageSize: 4, pageSizeOptions: [4, 8] }}
        />
        {list && <p role="status" className="text-sm text-fg">上次生成的清单包含 {list}</p>}
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-fg">受控排序与分页</h3>
        <p className="text-xs text-fg-muted">
          模拟服务端查询六款饮品的销量排行。搜索时页面更新查询条件并回到首页，每次只传入当前页的数据。
        </p>
        <ManualExample />
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-fg">分类汇总与多列排序</h3>
        <p className="text-xs text-fg-muted">
          每页两组，合计只统计匹配的饮品。依次点击单价和销量添加排序，再点切换方向。用置顶或取消调整优先级。
        </p>
        <DataTable
          mode="client"
          columns={REPORT_COLUMNS}
          data={MENU_ITEMS}
          rowKey={(row) => row.id}
          multiSort
          groupBy="category"
          searchable
          stickyHeader
          maxHeight={280}
          minWidth={680}
          columnVisibility
          columnSettings
          pagination={{ pageSize: 2, pageSizeOptions: [2, 4] }}
        />
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-fg">树形行与详情</h3>
        <p className="text-xs text-fg-muted">展开分类查看饮品。左侧详情开关独立展示销量说明，分页只计算顶层分类。</p>
        <DataTable<SalesNode>
          mode="client"
          columns={[{ key: 'name', title: '分类 / 饮品' }, { key: 'sold', title: '销量', sortable: true }]}
          data={TREE}
          rowKey={(row) => row.id}
          getSubRows={(row) => row.children}
          renderExpandedRow={(row) => row.name + '本周售出 ' + row.sold + ' 杯'}
          pagination={{ pageSize: 1, pageSizeOptions: [1, 2] }}
        />
      </section>
      <InventoryExample />
    </div>
  )
}
