---
applies-to:
  - 'src/components/ui/DatePicker.tsx'
  - 'src/components/ui/DateTimePicker.tsx'
  - 'src/utils/date.ts'
  - 'src/utils/dateSelection.ts'
  - 'src/utils/dateMatcher.ts'
---

# DatePicker / CalendarPanel 契约

## 兼容边界（不得破坏）

- 单日模式是默认模式：`value: string`（`'yyyy-MM-dd'` / `''`）+ `onChange: (v: string) => void`，与既有消费方和 E2E 保持一致。
- 触发器上 `disabled?: boolean` 只控制触发器；日期禁用用 `disabledDates?: DateMatcher`，两者不得合并或改名。
- 日期按钮保留 `aria-label="yyyy年m月d日"`、原生 `disabled`（`toBeDisabled` 与禁用态样式依赖）；导航/快捷按钮文案保持「上个月 / 下个月 / 今天 / 清除」，对话框 `aria-label` 保持「选择日期 / 选择日期时间」。
- `min` / `max` 只禁用日期不禁翻月/下拉跳转；导航与可选范围边界由 `startMonth` / `endMonth` 控制（越界月份内的日期同样禁用，包括补位日与「今天」按钮）。
- 全部按本地时区字符串纯函数处理，不引入日期库。

## ARIA 与键盘不变量

- 月历为 `table[role=grid]`（range/multiple 带 `aria-multiselectable`）+ `th[scope=col]` + `td[role=gridcell][aria-selected]`；月份标题是 live region（dropdown 模式用 sr-only 节点）。
- 只有 roving tabindex 目标按钮 `tabIndex=0`，其余 `-1`；焦点落点优先级：当前聚焦 > 选中锚点 > 今天 > 当月首个可选日（均须在当前视图且未禁用/隐藏）。
- 键位：←/→ 天、↑/↓ 周、Shift+←/→ 月、Shift+↑/↓ 年、PageUp/PageDown 月、Shift+PageUp/PageDown 年、Home/End 周首尾；移动跳过禁用/隐藏日，跨月自动翻页，受 `startMonth`/`endMonth` 约束。
- 弹层内 `autoFocus` 默认 true：`Popover.Content` 的 `onOpenAutoFocus` 必须 preventDefault，由 `CalendarPanel` 挂载后聚焦日期格；独立 `CalendarPanel` 默认 false。

## 选择模式与状态机

- `DatePicker` / `CalendarPanel` 用判别联合按 `mode` 收窄值类型：`single` → `string`，`range` → `DateRange = { from: string; to: string }`（`''` 未选），`multiple` → `string[]`（升序）。
- range 状态机只在 `src/utils/dateSelection.ts` 的 `addToRange` 实现：无 from 设起点；只有 from 时按先后归一化补全；完整（含 from===to）再点重新起区间。弹层在区间完成（`from && to`）时收起，首击不收起；multiple 不因点选收起；清除各回空值并收起。
- 面板自身点选引起的 value 变化不得触发「外部 value 跟随视图月」跳转（multiple 锚点变化场景）；外部 value 变化才跟随，且受边界钳制。
- 触发器回显：range `from ~ to` / `from ~`，multiple `join('、')`，空值回退模式默认 placeholder。

## Matcher

- `DateMatcher`：`boolean | string | string[] | { before?, after?, from?, to?, dayOfWeek? } | ((iso) => boolean)`；对象字段 AND，`before`/`after` 排他、`from`/`to` 含端点、`dayOfWeek` 用 JS `getDay()`（0=周日…6=周六）。
- `disabledDates`、`hiddenDates`、`modifiers` 共用 `matchesDate`；`min`/`max`、`startMonth`/`endMonth` 与 `disabledDates` 叠加。隐藏日渲染空 `gridcell`（`aria-hidden`），不可聚焦、不可点选。
- 命中 `modifiers` 的日期按钮输出 `data-modifiers="name1 name2"`；`renderDay` 只替换按钮内部内容，按钮的 `aria-label` 与交互保留。
