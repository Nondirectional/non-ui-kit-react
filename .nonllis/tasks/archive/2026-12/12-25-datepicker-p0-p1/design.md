# 设计：DatePicker P0 + P1

## 类型与模块

### `src/utils/date.ts`（纯增量）
- `buildMonthMatrix(y, m, weekStartsOn = 1)`：首列 = `(new Date(y, m-1, 1).getDay() - weekStartsOn + 7) % 7`。
- `startOfWeekInput(date, weekStartsOn = 1)`、新增 `endOfWeekInput(date, weekStartsOn = 1)`。
- 新增 `addMonthsInput(date, months)`、`addYearsInput(date, years)`：目标月日钳制到当月天数（1-31 +1 月 → 2-28/29），非法输入原样返回。
- 新增 `dayOfWeekInput(date): number`（0=周日…6=周六，非法返回 -1？→ 用 `new Date` 计算，非法输入由调用方保证；返回 0~6）。

### `src/utils/dateSelection.ts`
```ts
export interface DateRange { from: string; to: string } // '' = 未选
export const EMPTY_RANGE: DateRange
export function addToRange(range: DateRange, day: string): DateRange
export function isInRange(range: DateRange, day: string): boolean
export type RangePosition = 'start' | 'end' | 'middle' | 'single'
export function getRangePosition(range: DateRange, day: string): RangePosition | null
export function toggleDate(values: string[], day: string): string[] // 去重后升序
```
- `addToRange`：空 → `{from: day, to: ''}`；只有 from → `day < from ? {from: day, to: from} : {from, to: day}`；完整（含 from===to）→ `{from: day, to: ''}`。
- `isInRange`：无 from false；无 to 时仅 `day === from`；完整时 `from <= day <= to`。
- `getRangePosition`：无 from/不在区间 null；from===to 为 `single`；`day===from` start；`day===to` end；否则 middle。
- `toggleDate`：存在则删，否则追加，返回 `[...].sort()`。

### `src/utils/dateMatcher.ts`
```ts
export interface DateMatcherObject {
  before?: string
  after?: string
  from?: string
  to?: string
  dayOfWeek?: number[]
}
export type DateMatcher = boolean | string | string[] | DateMatcherObject | ((date: string) => boolean)
export function matchesDate(date: string, matcher?: DateMatcher): boolean
```
- 未传 matcher → false；boolean 原样；string 精确；string[] 包含；函数调用；对象各字段 AND（`before`: date < before，`after`: date > after，`from`: date >= from，`to`: date <= to，`dayOfWeek`: 包含 `dayOfWeekInput(date)`）。
- 非日期串传入函数以外的 matcher 不抛错（字符串比较按原值，正常调用方只传合法 iso）。

## CalendarPanel API（判别联合）

公共 props：`showToday?`、`initialMonth?`、`defaultMonth?`、`month?`、`onMonthChange?`、`min?`、`max?`、`disabledDates?`、`hiddenDates?`、`modifiers?`、`renderDay?`、`footer?`、`today?`、`autoFocus?`、`captionLayout?: 'label' | 'dropdown'`、`startMonth?`、`endMonth?`、`weekStartsOn?: 0..6`、`showOutsideDays?`、`onClear?`。

模式分支：
- `mode?: 'single'; value: string; onPick: (v: string) => void`
- `mode: 'range'; value: DateRange; onPick: (v: DateRange) => void`
- `mode: 'multiple'; value: string[]; onPick: (v: string[]) => void`

`YearMonth = { y: number; m: number }`；月份辅助函数（内部）：`toYearMonth(iso)`、`compareMonth(a,b)`、`clampMonth(month, start?, end?)`。

视图月状态：`month` 存在 → 受控（显示 `clamp(month)`）；否则 `useState(defaultMonth ?? initialMonth ?? 选中值月 ?? 当月)`。`goToMonth(next)`：先按 start/end 钳制，与当前相同则不动；非受控 setState；无论受控与否都回调 `onMonthChange(clamped)`。翻月按钮在到达边界时 `disabled`。非受控时 effect 监听选中锚点（single value / range.from / multiple 首项）变化，若可解析则跳到该月（受边界钳制）；受控时不干预。面板自身 `pick` 记录的预期锚点与变化后锚点相等时视为内部点选，不跟随（避免 multiple 切换锚点/range 补全抢视图）。

### 渲染结构
```
<div class="w-64" ref=root>
  头部: 标题(captionId) 或 两个 select(月份/年份) + 前后月按钮
  <table role="grid" aria-label={`${y}年${m}月`} aria-multiselectable={range||multiple || undefined}>
    <thead><tr><th scope="col" abbr="周一">一</th>…</tr></thead>
    <tbody>{weeks.map(week => <tr>
      {week.map(cell => <td role="gridcell" aria-selected={selected} aria-hidden={空补位 || undefined}>
        空补位（outside 且 !showOutsideDays 或 hidden）：无按钮
        否则 <button type="button" data-day=iso aria-label="yyyy年m月d日" tabIndex={roving?0:-1} disabled=... data-* >
          {renderDay ? renderDay(info) : cell.d}
        </button>
      </td>)}
    </tr>)}</tbody>
  </table>
  底部: 清除/今天 操作行 + footer 状态区
</div>
```
- 周表头按 `weekStartsOn` 旋转 `WEEKDAY_LABELS`（周一=1 默认）；每列表头 `abbr` 为「周一…周日」。
- 空补位 td 保持 `role=gridcell` 且 `aria-hidden`；`aria-selected={selected}` 始终输出布尔字符串。
- 日期按钮 class：保留现有基础类；range 选中：start/end `bg-accent text-accent-fg`，middle `bg-accent/15 text-fg`（若 token 不支持透明度则用 `bg-surface-hover`）；outside `text-fg-subtle`；today 未选 `ring-1 ring-accent text-accent`（与现状一致）。
- data 属性：`data-day`、`data-selected`、`data-today`、`data-disabled`、`data-outside`、`data-range-start`、`data-range-end`、`data-range-middle`、`data-modifiers`（空格分隔，仅在非空时出现）。
- 禁用判定：`(min && iso<min) || (max && iso>max) || (startMonth/endMonth 月份越界) || matchesDate(iso, disabledDates)`；隐藏判定：`matchesDate(iso, hiddenDates)`（隐藏格渲染空 td，不参与焦点/点选）。`startMonth`/`endMonth` 同时约束导航与可选日期（边界外补位日与「今天」按钮禁用）。
- `modifiers`：按 key 顺序计算 `matchesDate`，命中即加入 `CalendarDayInfo.modifiers`；`renderDay` 收到 `{ iso, y, m, d, selected, today, disabled, outside, rangePosition, modifiers }`，返回值替换按钮内文本。
- 月份标题：`label` 模式 `<span id={captionId} role="status" aria-live="polite">{y}年{m}月</span>`；`dropdown` 模式两个原生 `<select aria-label="月份">`/`<select aria-label="年份">` + sr-only `role=status aria-live=polite` 同文案节点。年份选项：`startMonth.y` 或视图年-50 起，`endMonth.y` 或视图年+50 止（`min`/`max` 只禁用日期，不限制下拉跳转）；月份选项按边界年禁用越界月。

### 键盘与焦点
- `focusedIso` state + `pendingFocusRef`；`rovingIso` 计算：`focusedIso` 若在当前视图且可选 → 否则选中锚点（single value / range.from / multiple[0]）若在当前视图且可选 → 否则 today 若在当前视图且可选 → 否则当前视图首个可选日（全禁用则 null）。仅 `iso === rovingIso` 的按钮 `tabIndex=0`，其余 `-1`。
- `autoFocus`：挂载时若有 `rovingIso` 则聚焦该按钮（DatePicker/DateTimePicker 弹层传 true 并 `onOpenAutoFocus` preventDefault，由面板 effect 落焦）。
- `onKeyDown`（表格容器事件委托）：解析当前 `data-day`；键位映射见 PRD；`Shift` 修饰月/年，忽略 ctrl/meta/alt；Home/End 用 `startOfWeekInput`/`endOfWeekInput`。步进函数返回候选 iso，`findFocusable` 沿方向循环（上限 3660 次）跳过禁用/隐藏日并检查 `startMonth`/`endMonth` 边界；无候选则不动。命中后 `setFocusedIso`；若月份变化则 `goToMonth` + `pendingFocusRef`，effect 在渲染后聚焦；同月直接聚焦目标按钮。
- 焦点事件：日期按钮 `onFocus` 更新 `focusedIso`。

## DatePicker API（判别联合）

公共 props 在现有基础上追加 CalendarPanel 的同名可选 props（`today`、`month`、`defaultMonth`、`onMonthChange`、`startMonth`、`endMonth`、`autoFocus`、`captionLayout`、`weekStartsOn`、`showOutsideDays`、`disabledDates`、`hiddenDates`、`modifiers`、`renderDay`、`footer`）。`disabled?: boolean` 仍是触发器禁用。`initialMonth` 不在 DatePicker 现有 API 中，仅 CalendarPanel 兼容保留。

模式分支：
- `mode?: 'single'; value: string; onChange: (v: string) => void`
- `mode: 'range'; value: DateRange; onChange: (v: DateRange) => void`
- `mode: 'multiple'; value: string[]; onChange: (v: string[]) => void`

- 触发器文本：single 现状；range：`from && to ? (from===to ? from : `${from} ~ ${to}`) : from ? `${from} ~` : placeholder`（默认 placeholder「选择日期范围」）；multiple：`value.length ? value.join('、') : placeholder`（默认「选择多个日期」）。
- 弹层：`Popover.Content` 的 `aria-label` 保持「选择日期」；`onOpenAutoFocus` 在 `autoFocus !== false` 时 preventDefault，面板挂载 effect 聚焦。
- 点选：single 回调后收起；range 回调 `addToRange` 结果，`next.from && next.to` 时收起；multiple 回调 `toggleDate` 结果，不收起。清除：回调空值并收起。
- `CalendarPanel` 内部负责模式状态机并把新值交给 `onPick`；`DatePicker` 只负责展示与收起规则。

## DateTimePicker
- 不改 API；复用 CalendarPanel 自动获得 ARIA/键盘/受控等 P0 行为；`Popover.Content` 同样 preventDefault + 面板 autoFocus（传 `autoFocus` 默认 true）。

## 测试与验证
- `src/utils/date.test.ts` 增补；新增 `src/utils/dateSelection.test.ts`、`src/utils/dateMatcher.test.ts`。
- `src/components/ui/DatePicker.test.tsx` 增补 P0/P1 用例（保持全部原用例不改断言）；`DateTimePicker.test.tsx` 保证原用例通过。
- 文档：`docs/src/examples/DatePickerExample.tsx` 增加范围/多选/禁用与标记/下拉跳转示例；`docs/src/components.ts` 更新描述；`README.md`、`llms.txt`、`CHANGELOG.md` 同步。
- 验证命令：`pnpm test`、`pnpm typecheck`、`pnpm -C docs build`。
