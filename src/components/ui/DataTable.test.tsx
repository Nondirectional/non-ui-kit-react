import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { DataTable, type Column, type DataTableProps } from './DataTable'

interface Row {
  id: number
  name: string
  amount: number
}

const columns: Column<Row>[] = [
  { key: 'id', title: 'ID', width: 60 },
  { key: 'name', title: '名称' },
  { key: 'amount', title: '金额', align: 'right', render: (row) => row.amount.toFixed(2) },
]

describe('DataTable 渲染', () => {
  it('渲染行与格式化单元格', () => {
    render(
      <DataTable columns={columns} data={[{ id: 1, name: '苹果', amount: 12.5 }]} rowKey={(row) => row.id} />,
    )
    expect(screen.getByText('苹果')).toBeInTheDocument()
    expect(screen.getByText('12.50')).toBeInTheDocument()
  })

  it('无 render 时读取 row[key]', () => {
    render(<DataTable columns={columns} data={[{ id: 7, name: '梨', amount: 0 }]} rowKey={(row) => row.id} />)
    expect(screen.getByText('7')).toBeInTheDocument()
  })

  it('空数据显示空态（可定制标题）', () => {
    render(<DataTable columns={columns} data={[]} rowKey={(row) => row.id} emptyTitle="暂无商品" />)
    expect(screen.getByText('暂无商品')).toBeInTheDocument()
  })

  it('loading 渲染骨架行（5 行）', () => {
    const { container } = render(
      <DataTable columns={columns} data={[]} rowKey={(row) => row.id} loading />,
    )
    expect(container.querySelectorAll('tbody tr')).toHaveLength(5)
  })

  it('接入分页时渲染分页条并透传翻页', () => {
    const onChange = vi.fn()
    render(
      <DataTable
        columns={columns}
        data={[{ id: 1, name: '苹果', amount: 1 }]}
        rowKey={(row) => row.id}
        pagination={{ page: 1, pageSize: 20, total: 45, onChange }}
      />,
    )
    expect(screen.getByText('共 45 条')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(onChange).toHaveBeenCalledWith(2, 20)
  })
})

describe('DataTable 受控模式', () => {
  const data = [
    { id: 1, name: '梨', amount: 1 },
    { id: 2, name: '苹果', amount: 2 },
  ]
  const props = {
    data,
    columns: [{ ...columns[0], sortable: true, width: '25%' }, columns[2]],
    rowKey: (row: Row) => row.id,
  }

  it('第 2 页按传入顺序展示，排序和翻页各自只通知一次', () => {
    const onSortChange = vi.fn()
    const onChange = vi.fn()
    const controlled = {
      ...props,
      onSortChange,
      pagination: { page: 2, pageSize: 2, total: 6, onChange },
    }
    const { rerender } = render(<DataTable {...controlled} sort={null} />)
    const click = () => fireEvent.click(screen.getByRole('button', { name: 'ID' }))
    click()
    expect(onSortChange.mock.calls).toEqual([[{ key: 'id', direction: 'desc' }]])
    rerender(<DataTable {...controlled} sort={{ key: 'id', direction: 'desc' }} />)
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['1', '1.00', '2', '2.00'])
    const head = screen.getByRole('columnheader', { name: 'ID' })
    expect(head).toHaveAttribute('aria-sort', 'descending')
    click()
    expect(onSortChange).toHaveBeenLastCalledWith({ key: 'id', direction: 'asc' })
    rerender(<DataTable {...controlled} sort={{ key: 'id', direction: 'asc' }} />)
    expect(head).toHaveAttribute('aria-sort', 'ascending')
    click()
    expect(onSortChange).toHaveBeenLastCalledWith({ key: 'id', direction: 'desc' })
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(onChange.mock.calls).toEqual([[3, 2]])
    expect(onSortChange).toHaveBeenCalledTimes(3)
  })

  it('未传 sort 保留静态表头、宽度、对齐和横滚', () => {
    render(<DataTable {...props} minWidth="40rem" onSortChange={vi.fn()} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('table')).toHaveStyle({ minWidth: '40rem' })
    expect(screen.getByRole('table').parentElement).toHaveClass('overflow-x-auto')
    expect(screen.getByText('ID')).toHaveStyle({ width: '25%' })
    expect(screen.getByText('1.00')).toHaveStyle({ textAlign: 'right' })
  })

  it('数字和字符串 ID 不冲突，换序保留行，切换 rowKey 后刷新身份', () => {
    const values = [1, '1']
    const columns: Column<string | number>[] = [
      { key: '', title: '类型', render: (value) => typeof value },
    ]
    const rowKey = (value: string | number) => value
    const { rerender } = render(<DataTable data={values} columns={columns} rowKey={rowKey} />)
    const original = screen.getByText('number')
    const reversed = [...values].reverse()
    rerender(<DataTable data={reversed} columns={columns} rowKey={rowKey} />)
    expect(screen.getByText('number')).toBe(original)
    rerender(<DataTable data={reversed} columns={columns} rowKey={(v) => typeof v} />)
    expect(screen.getByText('number')).not.toBe(original)
  })

  it('按字面量读取带点和空字符串列名，加载中不访问旧行', () => {
    const props = {
      data: [{ 'a.b': '字面值', '': '空键' }],
      columns: [{ key: 'a.b', title: '路径' }, { key: '', title: '其他' }],
      rowKey: vi.fn(() => 1),
    }
    const { rerender } = render(<DataTable {...props} loading />)
    expect(props.rowKey).not.toHaveBeenCalled()
    rerender(<DataTable {...props} />)
    expect(screen.getByText('字面值')).toBeInTheDocument()
    expect(screen.getByText('空键')).toBeInTheDocument()
    props.data[0]['a.b'] = '新值'
    rerender(<DataTable {...props} />)
    expect(screen.getByText('新值')).toBeInTheDocument()
  })

  it('复用 columns 数组追加列时同步更新表头与单元格', () => {
    const current = [columns[0]]
    const { rerender } = render(<DataTable {...props} columns={current} />)
    current.push(columns[1])
    rerender(<DataTable {...props} columns={current} />)
    expect(screen.getByRole('columnheader', { name: '名称' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '梨' })).toBeInTheDocument()
  })
})

describe('DataTable 本地模式', () => {
  const data: Row[] = [
    { id: 1, name: '苹果', amount: 2 },
    { id: 2, name: '香蕉', amount: 10 },
    { id: 3, name: '北京', amount: 20 },
    { id: 4, name: '上海', amount: 10 },
    { id: 5, name: '广州', amount: 3 },
  ]
  const props = {
    mode: 'client' as const,
    columns: columns.map((column) => ({ ...column, sortable: true })),
    data,
    rowKey: (row: Row) => row.id,
  }
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const ids = () => screen.getAllByRole('row').slice(1).map((row) => row.querySelector('td')?.textContent)
  const pagination = { pageSize: 2, pageSizeOptions: [2, 3] }

  it('类型区分本地配置与受控分页，accessor 推导出行类型', () => {
    interface WrapperProps<T> extends DataTableProps<T> {
      label: string
    }
    type Props = Parameters<typeof DataTable<Row>>[0]
    expectTypeOf<WrapperProps<Row>>().toExtend<Props>()
    type Base = Pick<DataTableProps<Row>, 'data' | 'columns' | 'rowKey'>
    type Local = Base & { mode: 'client'; pagination: { pageSize: number } }
    expectTypeOf<Local>().toExtend<Props>()
    expectTypeOf<Local & { sort: null }>().not.toExtend<Props>()
    expectTypeOf<Base & { pagination: { pageSize: number } }>().not.toExtend<Props>()
    expectTypeOf<NonNullable<Column<Row>['accessor']>>().parameter(0).toEqualTypeOf<Row>()
  })

  it('先对完整数组按数字排序再分页，同值稳定，排序回首页且不修改输入', () => {
    const original = [...data]
    render(<DataTable {...props} pagination={{ pageSize: 2 }} />)
    expect(screen.getByText('共 5 条')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveTextContent('2')
    click('下一页')
    expect(ids()).toEqual(['3', '4'])
    click('金额')
    expect(ids()).toEqual(['3', '2'])
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page')
    click('下一页')
    expect(ids()).toEqual(['4', '5'])
    click('金额')
    expect(ids()).toEqual(['1', '5'])
    expect(data).toEqual(original)
  })

  it('不传分页展示全部行，中文按 zh-CN 排序', () => {
    render(<DataTable {...props} />)
    click('名称')
    click('名称')
    expect(ids()).toEqual(['3', '5', '1', '4', '2'])
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('计算列按 accessor 排序，展示可单独格式化', () => {
    render(
      <DataTable {...props} columns={[
        columns[0],
        { key: 'double', title: '两倍', accessor: (row) => row.amount * 2 },
        { key: 'cost', title: '总额', sortable: true, accessor: (row) => row.id * row.amount,
          render: (row) => '订单' + row.id },
      ]} />
    )
    click('总额')
    expect(ids()).toEqual(['3', '4', '2', '5', '1'])
    expect(screen.getAllByRole('cell')[1]).toHaveTextContent('40')
    expect(screen.getAllByRole('cell')[2]).toHaveTextContent('订单3')
  })

  it('切换每页条数及外部更新 pageSize 时回首页', () => {
    const { rerender } = render(<DataTable {...props} pagination={pagination} />)
    click('下一页')
    fireEvent.click(screen.getByRole('combobox'))
    fireEvent.click(screen.getByRole('option', { name: '3' }))
    expect(ids()).toEqual(['1', '2', '3'])
    click('下一页')
    rerender(<DataTable {...props} pagination={{ pageSize: 1 }} />)
    expect(ids()).toEqual(['1'])
  })

  it('移除排序列恢复原序，切回默认模式只展示传入数据', () => {
    const { rerender } = render(<DataTable {...props} pagination={pagination} />)
    click('金额')
    expect(ids()).toEqual(['3', '2'])
    rerender(<DataTable {...props} columns={[columns[0]]} pagination={pagination} />)
    expect(ids()).toEqual(['1', '2'])
    rerender(<DataTable {...props} mode="manual" />)
    expect(ids()).toEqual(['1', '2', '3', '4', '5'])
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('缩减数据后停在有效末页，恢复数据不跳页，清空后显示空态', () => {
    const view = (rows: Row[]) => <DataTable {...props} data={rows} pagination={pagination} />
    const { rerender } = render(view(data))
    click('3')
    expect(ids()).toEqual(['5'])
    rerender(view(data.slice(0, 3)))
    expect(ids()).toEqual(['3'])
    rerender(view(data))
    expect(ids()).toEqual(['3', '4'])
    rerender(view([]))
    expect(screen.getByText('暂无数据')).toBeInTheDocument()
    rerender(view(data))
    expect(ids()).toEqual(['1', '2'])
  })
})

describe('DataTable 行选择', () => {
  const data: Row[] = [
    { id: 1, name: '苹果', amount: 1 },
    { id: 2, name: '香蕉', amount: 0 },
    { id: 3, name: '梨', amount: 4 },
    { id: 4, name: '桃', amount: 2 },
    { id: 5, name: '橙', amount: 3 },
  ]
  const props = {
    columns: [{ ...columns[0], sortable: true }, columns[1]],
    data,
    rowKey: (row: Row) => row.id,
  }
  const box = (name = '全选本页可选行') => screen.getByRole('checkbox', { name })
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  it('本页全选和取消只影响可选行，翻页与排序后按 ID 还原半选', () => {
    const onChange = vi.fn()
    render(
      <DataTable
        {...props}
        mode="client"
        pagination={{ pageSize: 3 }}
        rowSelection={{
          defaultSelectedKeys: [1],
          onChange,
          isRowDisabled: (row) => !row.amount,
          getRowLabel: (row) => '选择' + row.name,
        }}
      />,
    )
    expect(box()).toBePartiallyChecked()
    expect(box('选择香蕉')).toBeDisabled()
    fireEvent.click(box())
    expect(box()).toBeChecked()
    expect(box('选择香蕉')).not.toBeChecked()
    click('下一页')
    expect(box()).not.toBeChecked()
    fireEvent.click(box('选择桃'))
    expect(box()).toBePartiallyChecked()
    click('ID')
    expect(box('选择桃')).toBeChecked()
    expect(box('选择梨')).toBeChecked()
    expect(box()).toBePartiallyChecked()
    fireEvent.click(box())
    fireEvent.click(box())
    expect(onChange.mock.calls).toEqual([[[1, 3]], [[1, 3, 4]], [[1, 3, 4, 5]], [[1]]])
    click('下一页')
    expect(box()).toBeChecked()
    expect(box('选择苹果')).toBeChecked()
  })

  it('受控选择等待外部更新，保留未加载页并区分数字与字符串 ID', () => {
    const onChange = vi.fn()
    const batch = vi.fn()
    const view = (selectedKeys: (number | string)[]) => (
      <DataTable
        {...props}
        data={data.slice(0, 1)}
        rowSelection={{ selectedKeys, onChange, actions: [{ label: '处理', onClick: batch }] }}
      />
    )
    const { rerender } = render(view(['1', 99]))
    fireEvent.click(box('选择行 1'))
    expect(onChange.mock.calls).toEqual([[['1', 99, 1]]])
    expect(box('选择行 1')).not.toBeChecked()
    rerender(view(['1', 99, 1]))
    expect(box()).toBeChecked()
    click('处理')
    expect(batch.mock.calls).toEqual([[['1', 99, 1]]])
    fireEvent.click(box())
    expect(onChange).toHaveBeenLastCalledWith(['1', 99])
    expect(box()).toBeChecked()
  })

  it('手动换页不丢选择，批量回调拿到副本，工具栏可跨页清空', () => {
    const batch = vi.fn((keys: (string | number)[]) => keys.pop())
    const view = (page: number) => (
      <DataTable
        {...props}
        data={[data[page - 1]]}
        pagination={{ page, pageSize: 1, total: 5, onChange: vi.fn() }}
        rowSelection={{ actions: [{ label: '处理', onClick: batch }] }}
        toolbar={({ selectedKeys, clearSelection }) => (
          <button onClick={clearSelection}>清除 {selectedKeys.length}</button>
        )}
      />
    )
    const { rerender } = render(view(1))
    expect(screen.getByRole('button', { name: '处理' })).toBeDisabled()
    fireEvent.click(box())
    rerender(view(3))
    fireEvent.click(box())
    click('处理')
    expect(batch).toHaveReturnedWith(3)
    click('清除 2')
    expect(box()).not.toBeChecked()
    rerender(view(1))
    expect(box()).not.toBeChecked()
  })

  it('禁选、加载和空页不可全选，骨架与空态跨度包含选择列', () => {
    const { rerender } = render(<DataTable {...props} rowSelection={{ isRowDisabled: () => true }} />)
    expect(box()).toBeDisabled()
    rerender(<DataTable {...props} rowSelection loading />)
    expect(box()).toBeDisabled()
    expect(screen.getAllByRole('cell')).toHaveLength(15)
    rerender(<DataTable {...props} rowSelection data={[]} />)
    expect(box()).toBeDisabled()
    expect(screen.getByRole('cell')).toHaveAttribute('colspan', '3')
    rerender(<DataTable {...props} />)
    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})

describe('DataTable 搜索、列筛选和列显隐', () => {
  const data = [
    { id: 1, name: '苹果', amount: 2 },
    { id: 2, name: '苹果汁', amount: 10 },
    { id: 3, name: '苹果茶', amount: 12 },
    { id: 4, name: '梨汁', amount: 12 },
    { id: 5, name: '青苹果', amount: 4 },
  ]
  const props = {
    mode: 'client' as const,
    columns: [
      { ...columns[1], filterable: true },
      { key: 'double', title: '两倍', sortable: true, filterable: true,
        accessor: (row: Row) => row.amount * 2, render: (row: Row) => '金额' + row.amount },
    ],
    data,
    rowKey: (row: Row) => row.id,
    searchable: true,
    columnVisibility: true,
  }
  const search = (value: string) => fireEvent.change(screen.getByRole('searchbox'), { target: { value } })
  const filter = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText('筛选' + name), { target: { value } })
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const open = () => fireEvent.pointerDown(screen.getByRole('button', { name: '显示列' }), { button: 0 })
  const item = (name: string) => screen.getByRole('menuitemcheckbox', { name })
  const close = () => fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })

  it('搜索和列条件取交集，先过滤再按计算值排序分页，清空回首页', () => {
    render(<DataTable {...props} pagination={{ pageSize: 2 }} />)
    click('两倍')
    click('下一页')
    search('苹果')
    expect(screen.getByText('共 4 条')).toBeInTheDocument()
    expect(screen.getAllByRole('cell')[0]).toHaveTextContent('苹果茶')
    click('下一页')
    filter('两倍', '2')
    expect(screen.getByText('共 2 条')).toBeInTheDocument()
    expect(screen.getByText('苹果汁')).toBeInTheDocument()
    expect(screen.getByText('苹果茶')).toBeInTheDocument()
    filter('名称', '茶')
    expect(screen.getByText('共 1 条')).toBeInTheDocument()
    click('清空筛选')
    expect(screen.getByText('共 5 条')).toBeInTheDocument()
    expect(screen.getByText('梨汁')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('全局搜索使用数值和首行为空的原始值，不搜索展示文案', () => {
    render(<DataTable {...props} columns={[
      { key: 'code', title: '编码', accessor: (row) => row.id === 1 ? null : 'AbC' + row.id },
      props.columns[1],
    ]} />)
    search('abc2')
    expect(screen.getByText('AbC2')).toBeInTheDocument()
    search('24')
    expect(screen.getAllByText('金额12')).toHaveLength(2)
    search('金额')
    expect(screen.getByText('无匹配数据')).toBeInTheDocument()
  })

  it('远程只上报完整条件，不重排、切片或触发分页', () => {
    const onFiltersChange = vi.fn()
    const onChange = vi.fn()
    render(<DataTable {...props} mode="manual" onFiltersChange={onFiltersChange}
      pagination={{ page: 2, pageSize: 5, total: 50, onChange }} />)
    search('不存在')
    expect(screen.getAllByRole('row').slice(1).map((row) => row.querySelector('td')?.textContent))
      .toEqual(data.map((row) => row.name))
    filter('两倍', '24')
    expect(screen.getByText('共 50 条')).toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getAllByRole('cell')).toHaveLength(10)
    filter('两倍', '')
    click('清空筛选')
    expect(onFiltersChange.mock.calls).toEqual([
      [{ search: '不存在', columns: {} }],
      [{ search: '不存在', columns: { double: '24' } }],
      [{ search: '不存在', columns: {} }],
      [{ search: '', columns: {} }],
    ])
    expect(screen.getByText('共 50 条')).toBeInTheDocument()
    expect(screen.getAllByRole('cell')).toHaveLength(10)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('隐藏列保留筛选和选择，最后一列不可隐藏，空态和骨架按可见列对齐', () => {
    const { rerender } = render(<DataTable {...props} rowSelection />)
    fireEvent.click(screen.getByLabelText('选择行 2'))
    filter('名称', '汁')
    open()
    fireEvent.click(item('名称'))
    expect(item('两倍')).toHaveAttribute('aria-disabled', 'true')
    close()
    expect(screen.getAllByRole('columnheader')).toHaveLength(2)
    expect(screen.getAllByRole('cell')).toHaveLength(4)
    expect(screen.getByLabelText('选择行 2')).toBeChecked()
    search('苹果')
    expect(screen.getAllByRole('cell')).toHaveLength(2)
    search('无结果')
    expect(screen.getByRole('cell')).toHaveAttribute('colspan', '2')
    rerender(<DataTable {...props} rowSelection loading />)
    expect(screen.getAllByRole('cell')).toHaveLength(10)
    rerender(<DataTable {...props} columns={[props.columns[0]]} rowSelection />)
    expect(screen.getByRole('columnheader', { name: '名称' })).toBeInTheDocument()
  })

  it('受控条件等待外部回写，外部筛选后重置页码，结果缩减不出现越界空页', () => {
    const onFiltersChange = vi.fn()
    const view = (search: string, rows = data) => (
      <DataTable
        {...props}
        data={rows}
        filters={{ search, columns: {} }}
        onFiltersChange={onFiltersChange}
        pagination={{ pageSize: 1 }}
      />
    )
    const { rerender } = render(view(''))
    click('下一页')
    search('苹果')
    expect(onFiltersChange).toHaveBeenCalledWith({ search: '苹果', columns: {} })
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getByText('苹果汁')).toBeInTheDocument()
    rerender(view('苹果'))
    expect(screen.getByText('苹果')).toBeInTheDocument()
    click('4')
    expect(screen.getByText('青苹果')).toBeInTheDocument()
    rerender(view('苹果', data.slice(0, 3)))
    expect(screen.getByText('苹果茶')).toBeInTheDocument()
  })

  it('清空筛选保留其他页选择，恢复隐藏列不清除条件', () => {
    render(<DataTable {...props} rowSelection />)
    fireEvent.click(screen.getByLabelText('选择行 4'))
    filter('名称', '苹果')
    open()
    fireEvent.click(item('名称'))
    fireEvent.click(item('名称'))
    close()
    expect(screen.getByText('青苹果')).toBeInTheDocument()
    expect(screen.queryByText('梨汁')).toBeNull()
    click('清空筛选')
    expect(screen.getByLabelText('选择行 4')).toBeChecked()
  })

  it('加载骨架不会把筛选后的当前页重置为首页', () => {
    const view = (loading: boolean) => (
      <DataTable {...props} loading={loading} pagination={{ pageSize: 2 }} />
    )
    const { rerender } = render(view(false))
    search('苹果')
    click('下一页')
    expect(screen.getByText('青苹果')).toBeInTheDocument()
    rerender(view(true))
    rerender(view(false))
    expect(screen.getByText('青苹果')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('DataTable 固定布局和详情', () => {
  const props = {
    columns: [{ ...columns[0], sortable: true }, columns[1], columns[2]],
    data: [
      { id: 1, name: '苹果', amount: 1 },
      { id: 2, name: '香蕉', amount: 2 },
      { id: 3, name: '梨', amount: 3 },
    ],
    rowKey: (row: Row) => row.id,
    renderExpandedRow: (row: Row) => <span>{row.name}详情</span>,
  }
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const hide = (title: string) => {
    fireEvent.pointerDown(screen.getByRole('button', { name: '显示列' }), { button: 0 })
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: title }))
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
  }

  it('同一容器限高双向滚动，固定列按实测宽度累加，隐藏后重新定位', () => {
    const width = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(680)
    const bounds = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const sizes: Record<string, number> = { ID: 62.5, 名称: 121, 金额: 85, 库存: 98 }
      return new DOMRect(0, 0, sizes[this.textContent ?? ''] ?? 40, 36)
    })
    try {
      const fixed: Column<Row>[] = [
        { ...columns[2], fixed: 'right' },
        { ...columns[0], fixed: 'left', width: '10%' },
        { key: 'stock', title: '库存', fixed: 'right' },
        { ...columns[1], fixed: 'left' },
      ]
      render(<DataTable {...props} columns={fixed} columnVisibility rowSelection stickyHeader maxHeight={180} />)
      const table = screen.getByRole('table')
      expect(table.parentElement).toHaveClass('overflow-x-auto')
      expect(table.parentElement).toHaveStyle({ maxHeight: '180px' })
      const name = screen.getByText('名称')
      expect(name).toHaveStyle({ position: 'sticky', top: '0px', left: '142.5px' })
      expect(screen.getByText('苹果')).toHaveStyle({ left: '142.5px' })
      expect(screen.getByText('金额')).toHaveStyle({ right: '98px' })
      expect(screen.getByText('1.00')).toHaveStyle({ right: '98px' })
      hide('ID')
      expect(name).toHaveStyle({ left: '80px' })
      hide('库存')
      expect(screen.getByText('金额')).toHaveStyle({ right: '0px' })
      width.mockReturnValue(200)
      fireEvent(window, new Event('resize'))
      expect(name.style.left).toBe('')
      expect(screen.getByText('金额')).toHaveStyle({ right: '0px' })
    } finally {
      bounds.mockRestore()
      width.mockRestore()
    }
  })

  it('详情按行 ID 跨排序和分页保留，列跨度跟随显隐，不影响选中数', () => {
    render(<DataTable {...props} mode="client" pagination={{ pageSize: 2 }} rowSelection columnVisibility />)
    const button = screen.getByRole('button', { name: '行 1 的详情' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const detail = screen.getByText('苹果详情')
    expect(detail.closest('tr')?.id).toBe(button.getAttribute('aria-controls'))
    expect(detail.closest('td')).toHaveAttribute('colspan', '5')
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    hide('名称')
    expect(detail.closest('td')).toHaveAttribute('colspan', '4')
    click('ID')
    expect(screen.queryByText('苹果详情')).toBeNull()
    click('下一页')
    expect(screen.getByText('苹果详情')).toBeInTheDocument()
    click('行 1 的详情')
    expect(screen.queryByText('苹果详情')).toBeNull()
  })

  it('密度选择同步表头和数据行，受控模式只上报', () => {
    const { rerender } = render(<DataTable {...props} densitySelector />)
    const selectDensity = (name: string) => {
      fireEvent.click(screen.getByRole('combobox', { name: '表格密度' }))
      fireEvent.click(screen.getByRole('option', { name }))
    }
    selectDensity('紧凑')
    expect(screen.getByText('名称')).toHaveStyle({ paddingBlock: '4px' })
    expect(screen.getByText('苹果')).toHaveStyle({ paddingBlock: '4px' })
    const change = vi.fn()
    rerender(<DataTable {...props} densitySelector density="normal" onDensityChange={change} />)
    selectDensity('宽松')
    expect(change.mock.calls).toEqual([['comfortable']])
    expect(screen.getByText('苹果').style.paddingBlock).toBe('')
    rerender(<DataTable {...props} density="comfortable" />)
    expect(screen.getByText('苹果')).toHaveStyle({ paddingBlock: '12px' })
  })

  it('加载和空态计算展开列，默认不开启固定和密度控件', () => {
    const { rerender } = render(<DataTable {...props} rowSelection loading />)
    expect(screen.getAllByRole('cell')).toHaveLength(25)
    expect(screen.getByText('名称').style.position).toBe('')
    expect(screen.queryByRole('combobox')).toBeNull()
    rerender(<DataTable {...props} rowSelection data={[]} />)
    expect(screen.getByRole('cell')).toHaveAttribute('colspan', '5')
  })
})

describe('列设置', () => {
  const props = {
    columns, data: [{ id: 1, name: '苹果', amount: 5 }], rowKey: (row: Row) => row.id,
    columnSettings: true, columnVisibility: true,
  }
  const button = (name: string) => screen.getByRole('button', { name })
  const click = (name: string) => fireEvent.click(button(name))
  const widths = () => screen.getAllByRole('columnheader').map((cell) => cell.style.width)
  const headers = () => screen.getAllByRole('columnheader').map((cell) => cell.textContent)

  it('调宽遵守最小值，重排保留表头和数据对应关系，固定分组不能跨越', () => {
    const custom: Column<Row>[] = [{ ...columns[0], fixed: 'left' }, { ...columns[1], minWidth: 110 }, columns[2]]
    render(<DataTable {...props} columns={custom} />)
    click('列设置')
    const slider = screen.getByRole('slider', { name: '名称列宽' })
    fireEvent.change(slider, { target: { value: '50' } })
    expect(widths()[1]).toBe('110px')
    expect(button('右移ID')).toBeDisabled()
    expect(button('左移名称')).toBeDisabled()
    click('右移名称')
    expect(headers()).toEqual(['ID', '金额', '名称'])
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['1', '5.00', '苹果'])
    expect(widths()[2]).toBe('110px')
    click('重置列设置')
    expect(widths()).toEqual(['60px', '', ''])
  })

  it('超宽列能够恢复滑块允许的宽度', () => {
    const wide = [{ ...columns[0], minWidth: 4000 }, columns[1]]
    const table = <DataTable {...props} columns={wide} columnStorageKey="wide" />
    const view = render(table)
    click('列设置')
    fireEvent.change(screen.getByRole('slider', { name: 'ID列宽' }), { target: { value: '4200' } })
    view.unmount()
    render(table)
    expect(widths()[0]).toBe('4200px')
    click('列设置')
    click('重置列设置')
  })

  it('切换表标识分别恢复顺序、显隐与宽度，重置后重新挂载使用默认值', async () => {
    const table = (id: string) => <DataTable {...props} columnStorageKey={id} />
    const view = render(table('a'))
    click('列设置')
    click('左移金额')
    fireEvent.change(screen.getByRole('slider', { name: '金额列宽' }), { target: { value: '205' } })
    fireEvent.pointerDown(button('显示列'), { button: 0, ctrlKey: false })
    fireEvent.click(await screen.findByRole('menuitemcheckbox', { name: '名称' }))
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    view.rerender(table('b'))
    expect(headers()).toEqual(['ID', '名称', '金额'])
    view.rerender(table('a'))
    expect(headers()).toEqual(['ID', '金额'])
    expect(widths()[1]).toBe('205px')
    click('重置列设置')
    view.unmount()
    render(table('a'))
    expect(headers()).toEqual(['ID', '名称', '金额'])
    expect(widths()).toEqual(['60px', '', ''])
  })

  it('丢弃失效和重复列，补入新列，忽略错误宽度及损坏的 JSON', () => {
    const key = 'non-ui:columns:v1:old'
    localStorage.setItem(key, JSON.stringify({
      order: ['gone', 'amount', 'amount', 'id'], hidden: ['gone'], widths: { name: -20, gone: 170 },
    }))
    const view = render(<DataTable {...props} columnStorageKey="old" />)
    expect(headers()).toEqual(['金额', 'ID', '名称'])
    expect(widths()).toEqual(['', '60px', ''])
    view.unmount()
    localStorage.setItem(key, '{')
    render(<DataTable {...props} columnStorageKey="old" />)
    expect(headers()).toEqual(['ID', '名称', '金额'])
    localStorage.removeItem(key)
  })

  it('存储不可用时仍能调整和重置', () => {
    vi.stubGlobal('localStorage', undefined)
    try {
      render(<DataTable {...props} columnStorageKey="blocked" />)
      click('列设置')
      click('右移ID')
      expect(headers()).toEqual(['名称', 'ID', '金额'])
      click('重置列设置')
      expect(headers()).toEqual(['ID', '名称', '金额'])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('多排序、表头、树形和聚合', () => {
  interface Node extends Row { children?: Node[] }
  const data: Node[] = [
    { id: 1, name: '乙', amount: 4 },
    { id: 2, name: '甲', amount: 5 },
    { id: 3, name: '乙', amount: 2 },
    { id: 4, name: '甲', amount: 6 },
  ]
  const fields: Column<Node>[] = [
    { key: 'id', title: '编号', headerPath: ['商品', '信息'] },
    { key: 'name', title: '名称', headerPath: ['商品', '信息'], sortable: true },
    { key: 'amount', title: '金额', headerPath: ['商品', '交易'], sortable: true,
      aggregate: (items) => items.reduce((sum, item) => sum + item.amount, 0) },
  ]
  const props = { columns: fields, data, rowKey: (row: Node) => row.id }
  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
  const ids = () => screen.getAllByRole<HTMLTableCellElement>('cell').filter((cell) => cell.cellIndex === 0 && cell.colSpan === 1)
    .map((cell) => cell.textContent)

  it('按优先级排序、置顶、反向和取消，改变规则时回首页', () => {
    const unsorted = [data[2], data[1], data[0], data[3]]
    render(<DataTable {...props} data={unsorted} mode="client" multiSort pagination={{ pageSize: 2 }} />)
    click('下一页')
    click('名称')
    expect(ids()).toEqual(['3', '1'])
    click('金额')
    expect(ids()).toEqual(['1', '3'])
    click('优先按金额排序')
    expect(ids()).toEqual(['4', '2'])
    click(/^金额/)
    expect(ids()).toEqual(['3', '1'])
    click('取消金额排序')
    click('取消名称排序')
    expect(ids()).toEqual(['3', '2'])
  })

  it('受控多列排序只通知一次，等待回写且不重排当前页', () => {
    const change = vi.fn()
    render(<DataTable {...props} sorting={[{ key: 'name', direction: 'desc' }]} onSortingChange={change} />)
    click('金额')
    expect(change).toHaveBeenCalledExactlyOnceWith([
      { key: 'name', direction: 'desc' }, { key: 'amount', direction: 'desc' },
    ])
    expect(ids()).toEqual(['1', '2', '3', '4'])
    expect(screen.queryByText('置顶')).toBeNull()
  })

  it('手动模式可以内部维护规则顺序并上报，保留当前页原序', () => {
    const change = vi.fn()
    render(<DataTable {...props} multiSort onSortingChange={change} />)
    click('名称')
    click('金额')
    expect(change).toHaveBeenLastCalledWith([
      { key: 'name', direction: 'desc' }, { key: 'amount', direction: 'desc' },
    ])
    expect(ids()).toEqual(['1', '2', '3', '4'])
  })

  it('数字和字符串子行键独立选择，展开孙行后折叠父行无残留', () => {
    const change = vi.fn()
    render(<DataTable<string | number>
      data={['root']}
      columns={[{ key: 'value', title: '节点', accessor: (row) => row }]}
      rowKey={(row) => row}
      getSubRows={(row) => row === 'root' ? [1, '1'] : row === 1 ? ['grandchild'] : undefined}
      rowSelection={{ onChange: change, getRowLabel: (row) => typeof row + row }}
    />)
    click('行 root 的子行')
    click('行 1 的子行')
    fireEvent.click(screen.getByLabelText('number1'))
    fireEvent.click(screen.getByLabelText('string1'))
    expect(change).toHaveBeenLastCalledWith([1, '1'])
    expect(screen.getByText('grandchild')).toBeVisible()
    click('行 root 的子行')
    expect(screen.queryByText('grandchild')).toBeNull()
    expect(screen.getAllByRole('cell')).toHaveLength(2)
  })

  it('按可见叶列计算各层跨度，辅助列单列计算', async () => {
    render(<DataTable {...props} rowSelection columnVisibility />)
    expect(screen.getByText('商品')).toHaveAttribute('colspan', '3')
    expect(screen.getByText('信息')).toHaveAttribute('colspan', '2')
    fireEvent.pointerDown(screen.getByRole('button', { name: '显示列' }), { button: 0 })
    fireEvent.click(await screen.findByRole('menuitemcheckbox', { name: '编号' }))
    expect(screen.getByText('商品')).toHaveAttribute('colspan', '2')
    expect(screen.getByText('信息')).toHaveAttribute('colspan', '1')
  })

  it('子行独立排序和选择，详情与分支独立，收起移除全部后代', () => {
    const roots: Node[] = [{ ...data[0], children: [data[2], data[1]] }, data[3]]
    render(<DataTable {...props} data={roots} mode="client" getSubRows={(item) => item.children}
      pagination={{ pageSize: 1 }} rowSelection renderExpandedRow={(row) => '详情' + row.id} />)
    click('金额')
    click('下一页')
    click('行 1 的子行')
    expect(ids().length).toBe(3)
    expect(screen.getAllByRole('checkbox').map((el) => el.getAttribute('aria-label')))
      .toEqual(['全选本页可选行', '选择行 1', '选择行 2', '选择行 3'])
    click('行 2 的详情')
    click('行 1 的详情')
    click('行 1 的子行')
    expect(screen.queryByText('详情2')).toBeNull()
    expect(screen.getByText('详情1')).toBeVisible()
    expect(screen.getByText('共 2 条')).toBeVisible()
  })

  it('按组分页，筛选后重算叶行总计并回首页', () => {
    render(<DataTable {...props} mode="client" groupBy="name" searchable pagination={{ pageSize: 1 }} />)
    expect(screen.getByText('金额 6')).toBeVisible()
    expect(ids()).toEqual(['1', '3'])
    expect(screen.getByText('共 2 条')).toBeVisible()
    click('下一页')
    expect(screen.getByText('金额 11')).toBeVisible()
    expect(ids()).toEqual(['2', '4'])
    fireEvent.change(screen.getByLabelText('全局搜索'), { target: { value: '5' } })
    expect(screen.getByText('金额 5')).toBeVisible()
    expect(ids()).toEqual(['2'])
    expect(screen.getByText('共 1 条')).toBeVisible()
  })

  it('树形分组只汇总过滤后的叶行，折叠不改变结果', () => {
    const roots: Node[] = [{ ...data[0], children: [data[2], data[1]] }]
    render(<DataTable {...props} data={roots} mode="client" getSubRows={(item) => item.children}
      groupBy="name" searchable />)
    expect(screen.getByText('金额 7')).toBeVisible()
    fireEvent.change(screen.getByLabelText('全局搜索'), { target: { value: '甲' } })
    expect(screen.getByText('金额 5')).toBeVisible()
    click('行 1 的子行')
    expect(screen.getByText('甲')).toBeVisible()
    expect(screen.getByText('金额 5')).toBeVisible()
  })
})

describe('虚拟窗口和单元格编辑', () => {
  const data = Array.from({ length: 10_000 }, (_, index) =>
    Object.freeze({ id: index + 1, name: '商品' + (index + 1), amount: index }))
  const props = { data, columns, rowKey: (row: Row) => row.id }
  const button = (name: string) => screen.getByRole('button', { name })
  const input = () => screen.getByRole('textbox')
  const key = (key: string) => fireEvent.keyDown(input(), { key })
  const change = (value: string) => fireEvent.change(input(), { target: { value } })
  const editable = (onCommit: (value: string, row: Row) => Promise<void>): Column<Row>[] => [
    columns[0], columns[1], { ...columns[2], edit: {
      validate: (value) => value.trim() ? undefined : '不能为空', onCommit,
    } },
  ]

  it('一万行只挂载窗口和缓冲行，全选仍覆盖整页', () => {
    const onChange = vi.fn()
    const view = render(<DataTable {...props} virtual={{ overscan: 1 }} rowSelection={{ onChange }} />)
    const count = () => view.container.querySelectorAll('tbody[data-index]').length
    const small = count()
    expect(small).toBeGreaterThan(0)
    expect(small).toBeLessThan(30)
    fireEvent.click(screen.getByLabelText('全选本页可选行'))
    expect(onChange.mock.calls[0][0]).toHaveLength(10_000)
    view.rerender(<DataTable {...props} virtual={{ overscan: 6 }} />)
    expect(count()).toBe(small + 5)
    view.rerender(<DataTable {...props} data={[]} virtual />)
    expect(screen.getByText('暂无数据')).toBeVisible()
  })

  it('滚出再返回恢复原始键上的草稿及校验错误，其他行仍使用自己的值', async () => {
    const commit = vi.fn()
    render(<DataTable {...props} columns={editable(commit)} virtual stickyHeader />)
    const viewport = screen.getByRole('table').parentElement!
    fireEvent.click(button('编辑行 1 的金额'))
    expect(input()).toHaveValue('0')
    change(' ')
    key('Enter')
    expect(screen.getByRole('alert')).toHaveTextContent('不能为空')
    fireEvent.scroll(viewport, { target: { scrollTop: 4100 } })
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
    fireEvent.click(button('编辑行 101 的金额'))
    expect(input()).toHaveValue('100')
    change('202')
    fireEvent.scroll(viewport, { target: { scrollTop: 0 } })
    await waitFor(() => expect(input()).toHaveValue(' '))
    expect(screen.getByRole('alert')).toHaveTextContent('不能为空')
    expect(commit).not.toHaveBeenCalled()
  })

  it('离屏期间的提交失败附着到原单元格，重新挂载不抢焦点', async () => {
    let reject!: (reason: Error) => void
    const commit = () => new Promise<void>((_, fail) => { reject = fail })
    render(<DataTable {...props} columns={editable(commit)} virtual />)
    const viewport = screen.getByRole('table').parentElement!
    fireEvent.click(button('编辑行 1 的金额'))
    change('33')
    key('Enter')
    expect(input()).toHaveAttribute('readonly')
    fireEvent.scroll(viewport, { target: { scrollTop: 4100 } })
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
    reject(new Error('暂时不可用'))
    await Promise.resolve()
    fireEvent.scroll(viewport, { target: { scrollTop: 0 } })
    expect(await screen.findByRole('alert')).toHaveTextContent('暂时不可用')
    expect(input()).not.toHaveFocus()
    expect(input()).toHaveValue('33')
    expect(input()).not.toHaveAttribute('readonly')
  })

  it.each([true, false])('提交中滚出再挂载，完成时仅恢复仍在编辑器中的焦点 %s', async (refocus) => {
    let resolve!: () => void
    const commit = () => new Promise<void>((done) => { resolve = done })
    render(<DataTable {...props} columns={editable(commit)} virtual />)
    const viewport = screen.getByRole('table').parentElement!
    fireEvent.click(button('编辑行 1 的金额'))
    key('Enter')
    fireEvent.scroll(viewport, { target: { scrollTop: 4100 } })
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
    fireEvent.scroll(viewport, { target: { scrollTop: 0 } })
    const pending = await screen.findByRole('textbox')
    const other = button('编辑行 2 的金额')
    if (refocus) pending.focus()
    else other.focus()
    resolve()
    const trigger = await screen.findByRole('button', { name: '编辑行 1 的金额' })
    expect(refocus ? trigger : other).toHaveFocus()
  })

  it('虚拟分组保留树形子行与汇总，展开详情不改变分页总数', () => {
    const grouped: Column<Row>[] = [columns[1], { ...columns[2], fixed: 'right',
      aggregate: (items) => items.reduce((sum, row) => sum + row.amount, 0),
    }]
    render(<DataTable {...props} mode="client" data={data.slice(0, 3)} columns={grouped}
      groupBy="name" pagination={{ pageSize: 1 }} virtual
      getSubRows={(row) => row.id === 1 ? data.slice(5, 7) : undefined}
      renderExpandedRow={(row) => '详情' + row.id} />)
    expect(screen.getByText('金额 11')).toBeVisible()
    fireEvent.click(button('行 1 的子行'))
    fireEvent.click(button('行 6 的详情'))
    expect(screen.getByText('详情6')).toBeVisible()
    expect(screen.getByText('共 3 条')).toBeVisible()
    fireEvent.click(button('下一页'))
    expect(screen.getByText('商品2')).toBeVisible()
    expect(screen.queryByText('详情6')).toBeNull()
  })

  it('普通表格可校验、取消、失败后重试并恢复焦点，不修改入参', async () => {
    const commit = vi.fn().mockRejectedValueOnce(new Error('服务忙')).mockResolvedValueOnce(undefined)
    render(<DataTable {...props} data={data.slice(0, 2)} columns={editable(commit)} />)
    const start = () => button('编辑行 1 的金额')
    fireEvent.click(start())
    expect(input()).toHaveFocus()
    change('')
    key('Enter')
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(commit).not.toHaveBeenCalled()
    key('Escape')
    expect(start()).toHaveFocus()
    fireEvent.click(start())
    change('45')
    fireEvent.keyDown(input(), { key: 'Enter', isComposing: true })
    expect(commit).not.toHaveBeenCalled()
    key('Enter')
    key('Enter')
    expect(await screen.findByRole('alert')).toHaveTextContent('服务忙')
    expect(input()).toHaveValue('45')
    expect(input()).toHaveFocus()
    key('Enter')
    await waitFor(() => expect(start()).toHaveFocus())
    expect(commit).toHaveBeenCalledTimes(2)
    expect(commit).toHaveBeenLastCalledWith('45', data[0])
    expect(data[0].amount).toBe(0)
  })

  it('排序后草稿跟随行，隐藏再恢复列时不丢失', async () => {
    render(<DataTable {...props} mode="client" data={data.slice(0, 3)} columnVisibility
      columns={[{ ...columns[0], sortable: true }, ...editable(vi.fn()).slice(1)]} />)
    fireEvent.click(button('编辑行 1 的金额'))
    change('222')
    fireEvent.click(button('ID'))
    expect(input().closest('tr')).toHaveTextContent('商品1')
    fireEvent.pointerDown(button('显示列'), { button: 0 })
    const toggle = await screen.findByRole('menuitemcheckbox', { name: '金额' })
    fireEvent.click(toggle)
    expect(screen.queryByRole('textbox', { hidden: true })).toBeNull()
    fireEvent.click(toggle)
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(input()).toHaveValue('222')
  })
})

describe('DataTable 表面层次', () => {
  const base = { columns, data: [{ id: 1, name: '苹果', amount: 1 }], rowKey: (row: Row) => row.id }

  it('工具条与表格左缘对齐且不加投影，表格容器以 shadow-card 承托，数据行不加投影', () => {
    const { container } = render(<DataTable {...base} mode="client" searchable></DataTable>)
    const toolbar = container.querySelector('.space-y-3 > div:first-child')!
    expect(toolbar.className).toBe('flex flex-wrap items-center gap-2')
    expect(screen.getByRole('table').parentElement).toHaveClass('bg-surface', 'shadow-card')
    for (const row of screen.getAllByRole('row')) {
      expect(row.className).not.toMatch(/shadow-/)
    }
  })

  it('列设置浮起面板用 shadow-raised', () => {
    render(<DataTable {...base} columnSettings></DataTable>)
    fireEvent.click(screen.getByRole('button', { name: '列设置' }))
    const panel = screen.getByRole('slider', { name: '名称列宽' }).closest('div.basis-full')!
    expect(panel).toHaveClass('bg-surface', 'shadow-raised')
  })

  it('展开详情槽用 shadow-inset 呈现内凹', () => {
    render(
      <DataTable
        {...base}
        renderExpandedRow={(row: Row) => row.name + '详情'}
      ></DataTable>,
    )
    fireEvent.click(screen.getByRole('button', { name: '行 1 的详情' }))
    expect(screen.getByText('苹果详情').closest('div.sticky')).toHaveClass('sticky', 'bg-surface-hover', 'shadow-inset')
  })
})
