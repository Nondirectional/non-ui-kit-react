import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useState } from 'react'
import { IconCheck } from '../../icons'
import { Button } from './Button'
import type { Column } from './DataTable'
import { Input } from './Input'
import { POPOVER_SURFACE_CLASS, SELECT_ITEM_CLASS } from './select-search'

export interface DataTableFilters {
  search: string
  columns: Record<string, string>
}

export interface FilterProps<T> {
  columns: Column<T>[]
  /** 启用跨列搜索。手动模式需要 onFiltersChange。 */
  searchable?: boolean
  /** 传入时受控，列条件按 column.key 索引。 */
  filters?: DataTableFilters
  onFiltersChange?: (filters: DataTableFilters) => void
  /** 在工具栏显示列显隐菜单。 */
  columnVisibility?: boolean
}

export function useFilters<T>(props: FilterProps<T>, client: boolean) {
  const [local, setLocal] = useState<DataTableFilters>({ search: '', columns: {} })
  const current = props.filters ?? local
  const enabled = client || !!props.onFiltersChange
  const readOnly = !!props.filters && !props.onFiltersChange
  const searchable = enabled && props.searchable
  const filterable = enabled ? props.columns.filter((column) => column.filterable) : []
  // 只应用仍有控件的条件。隐藏列仍在原始列集合中，移除列则不会留下不可清除的条件。
  const search = searchable ? current.search : ''
  const entries = filterable.flatMap(({ key }) => {
    const value = Object.hasOwn(current.columns, key) ? current.columns[key] : ''
    return value ? [[key, value] as const] : []
  })
  const columns = Object.fromEntries(entries)
  const hasInput = !!search || entries.length > 0

  function change(next: DataTableFilters) {
    if (!props.filters) setLocal(next)
    props.onFiltersChange?.(next)
  }

  const controls = (searchable || filterable.length > 0) && (
    <>
      {searchable && (
        <div className="w-52 max-w-full">
          <Input
            type="search"
            aria-label="全局搜索"
            placeholder="搜索全部列"
            readOnly={readOnly}
            value={search}
            onChange={(event) => change({ search: event.target.value, columns })}
          />
        </div>
      )}
      {filterable.map(({ key, title }) => (
        <div key={key} className="w-40 max-w-full">
          <Input
            aria-label={'筛选' + title}
            placeholder={'筛选' + title}
            readOnly={readOnly}
            value={Object.hasOwn(columns, key) ? columns[key] : ''}
            onChange={(event) => {
              const next = { ...columns, [key]: event.target.value }
              if (!next[key]) delete next[key]
              change({ search, columns: next })
            }}
          />
        </div>
      ))}
      {hasInput && !readOnly && (
        <Button type="button" size="sm" onClick={() => change({ search: '', columns: {} })}>
          清空筛选
        </Button>
      )}
    </>
  )
  const terms = entries.flatMap(([key, value]) => value.trim() ? [[key, value.trim()] as const] : [])
  return {
    controls,
    search: search.trim(),
    entries: terms,
    active: !!search.trim() || terms.length > 0,
  }
}

export function useVisibleColumns<T>(columns: Column<T>[], columnVisibility: boolean | undefined,
  hidden: Set<string>, setHidden: (keys: Set<string>) => void,
) {
  if (!columnVisibility || !columns.length) return { visible: columns, menu: null }

  const visible = columns.filter(({ key }) => !hidden.has(key))
  // 动态移除最后一个可见列时恢复首列，选择框不计入数据列。
  if (!visible.length) visible.push(columns[0])
  const keys = new Set(visible.map(({ key }) => key))
  const menu = (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button type="button" size="sm">显示列</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          aria-label="显示列"
          sideOffset={4}
          className={POPOVER_SURFACE_CLASS + ' max-h-72 min-w-36 overflow-y-auto p-1'}
        >
          {columns.map(({ key, title }) => (
            <DropdownMenu.CheckboxItem
              key={key}
              className={SELECT_ITEM_CLASS}
              checked={keys.has(key)}
              disabled={keys.size === 1 && keys.has(key)}
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={(checked) => {
                const next = new Set(columns.map((column) => column.key))
                for (const visibleKey of keys) next.delete(visibleKey)
                if (checked) next.delete(key)
                else next.add(key)
                setHidden(next)
              }}
            >
              <DropdownMenu.ItemIndicator className="absolute left-2.5 text-accent">
                <IconCheck />
              </DropdownMenu.ItemIndicator>
              {title}
            </DropdownMenu.CheckboxItem>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
  return { visible, menu }
}
