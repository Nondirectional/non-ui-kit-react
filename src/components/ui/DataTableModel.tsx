import { useState } from 'react'
import type { Column } from './DataTable'
import type { TableSort } from './Table'
import { Button } from './Button'

export interface ModelProps<T> {
  /** 启用有序多列排序。手动模式只通知消费方。 */
  multiSort?: boolean
  sorting?: readonly TableSort[]
  onSortingChange?: (rules: TableSort[]) => void
  /** 所有层级的 rowKey 需全局唯一。 */
  getSubRows?: (item: T) => readonly T[] | undefined
}

export function useMultiSort<T>(props: ModelProps<T> & { columns: Column<T>[] }, client: boolean) {
  const [local, setLocal] = useState<TableSort[]>([])
  const enabled = props.multiSort || props.sorting !== undefined
  const source = props.sorting ?? local
  const rules = source.filter(({ key }, index) =>
    props.columns.some((c) => c.sortable && c.key === key) &&
    source.findIndex((rule) => rule.key === key) === index)
  if (!props.sorting && rules.length !== local.length) setLocal(rules)
  if (!enabled) return
  const editable = (client && props.sorting === undefined) || !!props.onSortingChange
  function change(next: TableSort[]) {
    if (props.sorting === undefined) setLocal(next)
    props.onSortingChange?.(next)
  }
  return {
    rules,
    controls: rules.length > 0 && rules.map((rule, index) => {
      const title = props.columns.find((c) => c.key === rule.key)!.title
      const rest = rules.filter((item) => item !== rule)
      return (
        <div key={rule.key} className="flex items-center gap-1 text-sm">
          {index + 1}. {title} {rule.direction === 'desc' ? '↓' : '↑'}
          {editable && index > 0 && (
            <Button type="button" size="sm" aria-label={'优先按' + title + '排序'}
              onClick={() => change([rule, ...rest])}>置顶</Button>
          )}
          {editable && (
            <Button type="button" size="sm" aria-label={'取消' + title + '排序'}
              onClick={() => change(rest)}>取消</Button>
          )}
        </div>
      )
    }),
    header({ key, title }: Column<T>) {
      const index = rules.findIndex((rule) => rule.key === key)
      const active = rules[index]
      return (
        <button
          type="button"
          disabled={!editable}
          className="rounded-sm focus-visible:ring-2 focus-visible:ring-focus"
          onClick={() => change(active
            ? rules.map((rule) => rule === active
              ? { key, direction: active.direction === 'desc' ? 'asc' : 'desc' } : rule)
            : [...rules, { key, direction: 'desc' }])}
        >
          {title}
          {active && <span aria-label={`第${index + 1}优先，${active.direction === 'desc' ? '降序' : '升序'}`}>
            {active.direction === 'desc' ? '↓' : '↑'}{index + 1}
          </span>}
        </button>
      )
    },
  }
}

export interface ItemRow<T> {
  item: T
  key: string | number
  id: string
  children?: ItemRow<T>[]
}

export function wrapRows<T>(data: readonly T[], rowKey: (row: T) => string | number,
  getSubRows: ModelProps<T>['getSubRows']): ItemRow<T>[] {
  return data.map((item) => {
    const key = rowKey(item)
    const children = getSubRows?.(item)
    return {
      item, key, id: typeof key + ':' + key,
      children: children?.length ? wrapRows(children, rowKey, getSubRows) : undefined,
    }
  })
}

// 分组只改变本地分页单位。汇总行没有业务 ID，不进入选择、详情或排序。
export function groupPage<T, R extends {
  id: string
  original: ItemRow<T>
  subRows: R[]
  getValue: (id: string) => unknown
}>(roots: R[], group: Column<T>, page: number, size: number, id: string) {
  const groups = new Map<unknown, R[]>()
  for (const row of roots) {
    const value = row.getValue(id)
    const members = groups.get(value)
    if (members) members.push(row)
    else groups.set(value, [row])
  }
  const summaries = new Map<string, { label: string; leaves: T[] }>()
  const rows: R[] = []
  for (const [value, members] of [...groups].slice((page - 1) * size, page * size)) {
    const leaves: T[] = []
    function collect(row: R) {
      if (!row.original.children) leaves.push(row.original.item)
      else row.subRows.forEach(collect)
    }
    members.forEach(collect)
    summaries.set(members[0].id, { label: group.title + ' · ' + String(value ?? '未填写'), leaves })
    for (const member of members) rows.push(member)
  }
  return { rows, summaries, total: groups.size }
}
