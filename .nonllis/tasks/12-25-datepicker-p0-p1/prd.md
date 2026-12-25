# 增强 DatePicker：键盘/ARIA 与范围/多选能力

Tier: large

## Goal
借鉴 react-day-picker v10 的设计，在保持现有 `DatePicker` / `CalendarPanel` / `DateTimePicker` 受控字符串契约与全部既有测试通过的前提下，补齐 P0（键盘导航、ARIA 日历语义、data 属性、可注入 today 与受控月份）和 P1（range/multiple 选择模式、统一日期 Matcher、renderDay/footer 插槽、showOutsideDays/weekStartsOn），并同步文档与导出。

## Requirements

### P0 无障碍与导航
- `src/components/ui/DatePicker.tsx`：`CalendarPanel` 改为 `table[role=grid]` / `tr` / `td[role=gridcell][aria-selected]` / `th[scope=col]`；周表头不再 `aria-hidden`；日期按钮去掉 `aria-pressed`，保留 `aria-label="yyyy年m月d日"` 文本格式、原生 `disabled` 与「上个月 / 下个月 / 今天 / 清除」文案，保证现有测试与 E2E 定位不破裂；range/multiple 时 grid 带 `aria-multiselectable`；月份标题为 `role=status aria-live=polite`（下拉模式用 sr-only 状态节点）。
- 日期格按钮输出 `data-day`、`data-selected`、`data-today`、`data-disabled`、`data-outside`（按需出现），供样式与测试定位。
- 键盘导航 + roving tabindex：仅一个日期按钮 `tabIndex=0`；初始焦点优先级 选中日 > 今天 > 当月首个可选日；←/→ 天、↑/↓ 周、Shift+←/→ 月、Shift+↑/↓ 年、PageUp/PageDown 月、Shift+PageUp/PageDown 年、Home/End 周首尾；移动跳过禁用/隐藏日并跨月切换视图；受 `startMonth`/`endMonth` 边界约束。
- 新增可选 props（`CalendarPanel` 与 `DatePicker`）：`today`（注入本地今天 `'yyyy-MM-dd'`）、`month`（受控展示月）、`defaultMonth`（非受控初始月，`initialMonth` 保留为兼容别名）、`onMonthChange`、`startMonth`/`endMonth`、`captionLayout?: 'label' | 'dropdown'`（默认 `label` 保持外观，`dropdown` 渲染月份/年份原生 select 快速跳转）、`autoFocus`（弹层打开默认聚焦日期格；独立面板默认 false）。非受控面板在外部 `value` 变化到其它月份时跟随视图。

### P1 选择模式与 Matcher
- `DatePicker` 与 `CalendarPanel` 以判别联合扩展 `mode`：
  - `mode?: 'single'`（默认）：保持 `value: string` / `onChange`/`onPick: (v: string) => void` 不变。
  - `mode: 'range'`：值模型 `DateRange = { from: string; to: string }`（`''` 表示未选，`EMPTY_RANGE` 常量）；点击按 addToRange 状态机：无 from → `{from: day, to: ''}`；有 from 无 to → 按先后归一化补全；已完整（含 from===to）→ 重新以 `{from: day, to: ''}` 开始。DatePicker 在区间完成时收起，首击不收起；触发器回显 `from ~ to` / `from ~` / placeholder。
  - `mode: 'multiple'`：值模型 `string[]`（升序去重），点击切换选中，弹层不因点选收起；触发器回显 `join('、')` / placeholder。
  - `clearable` 清除分别回传 `''` / `EMPTY_RANGE` / `[]` 并收起。
- 纯函数沉淀到 `src/utils/dateSelection.ts`（`DateRange`、`EMPTY_RANGE`、`addToRange`、`isInRange`、`getRangePosition`、`toggleDate`）与 `src/utils/dateMatcher.ts`（`DateMatcher` 类型 + `matchesDate`）；`src/utils/date.ts` 增补 `addMonthsInput`、`addYearsInput`、`endOfWeekInput`，`buildMonthMatrix` 与 `startOfWeekInput` 增加可选 `weekStartsOn`（默认 1 周一，保持既有行为）。
- `DateMatcher`：`boolean | string | string[] | { before?; after?; from?; to?; dayOfWeek? } | ((iso: string) => boolean)`，对象字段为 AND 语义，`before`/`after` 排他、`from`/`to` 含边界，`dayOfWeek` 采用 JS `getDay()` 编号（0=周日…6=周六）。新增 `disabledDates?: DateMatcher`（与触发器 `disabled?: boolean` 不冲突）、`hiddenDates?: DateMatcher`、`modifiers?: Record<string, DateMatcher>`；与既有 `min`/`max` 叠加生效；命中 modifiers 的日期按钮输出 `data-modifiers="a b"`。
- 插槽与显示：`renderDay?: (day: CalendarDayInfo) => ReactNode` 替换日期按钮内部内容（按钮仍保留 `aria-label` 与交互）；`footer?: ReactNode` 渲染在底部 `role=status aria-live=polite` 区域；`showOutsideDays?: boolean`（默认 false 保持空位，true 时渲染前后月日期并支持点选/键盘）；`weekStartsOn?: 0..6`（默认 1）。
- `src/index.ts` 导出新增组件类型与纯函数；`docs/src/examples/DatePickerExample.tsx`、`docs/src/components.ts`、`README.md`、`llms.txt`、`CHANGELOG.md` 同步可运行示例与接口说明。

### Non-goals
- 不引入 `date-fns` 等日期库；不实现 labels/formatters 全覆盖、周数、多月份视图、动画（P2）。
- 不改变 `DateTimePicker` 既有 value 格式与行为；不改 `DatePicker` 现有 props 语义（`disabled` 仍为触发器禁用，`min`/`max` 仍只禁日期不禁翻月）。
- 不迁移非 Gregorian 历法、不照搬 `rdp-*` 类名体系。

## Acceptance Criteria
- [ ] 既有 `DatePicker` / `DateTimePicker` / `date` 测试全部通过，原有 props 与 DOM 可访问名（对话框名、日期按钮 `aria-label`、导航/今天/清除按钮文案）不变。
- [ ] 新增单测覆盖：grid/row/gridcell/columnheader 语义与 `aria-selected`、data 属性、键盘全键位与跳过禁用/隐藏日、跨月/边界、初始焦点、受控月份与 `onMonthChange`、下拉跳转、`today` 注入、`showOutsideDays`、`weekStartsOn`、`disabledDates`/`hiddenDates`/`modifiers`、`renderDay`/`footer`、range 状态机（含倒序点击、重置、收起时机）、multiple 切换与排序、纯函数（date/dateSelection/dateMatcher）。
- [ ] `pnpm test`、`pnpm typecheck`、`pnpm -C docs build` 全部通过；文档示例展示单日/范围/多选/禁用与标记。

## Plan
1. 纯函数与类型层（≤45 分钟）：补 `src/utils/date.ts`、新增 `dateSelection.ts` / `dateMatcher.ts` 与单测。验证：`pnpm test src/utils`、`pnpm typecheck`。
2. CalendarPanel P0（≤45 分钟）：表格语义/ARIA/data 属性、键盘导航与 roving tabindex、受控月份与边界、`today`/`captionLayout`/`autoFocus`。验证：`pnpm test src/components/ui/DatePicker.test.tsx`、`pnpm typecheck`。
3. P1 选择模式与插槽（≤45 分钟）：`mode` 判别联合、range/multiple、Matcher、`renderDay`/`footer`/`showOutsideDays`/`weekStartsOn`，并接入 DatePicker 触发器与收起规则。验证：`pnpm test`、`pnpm typecheck`。
4. 导出与文档（≤45 分钟）：`src/index.ts`、docs 示例与页面说明、README、llms.txt、CHANGELOG。验证：`pnpm test`、`pnpm typecheck`、`pnpm -C docs build`。
