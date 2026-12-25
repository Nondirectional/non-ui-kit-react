import { fireEvent, render, screen } from '@testing-library/react'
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
