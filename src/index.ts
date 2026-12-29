/// <reference types="vite/client" />
/**
 * @non/ui 统一入口。消费方一律 `import { Button } from '@non/ui'`。
 * select-search.tsx 是 searchable 弹层的内部共享件，不进 barrel。
 *
 * 顶部 triple-slash 引入 vite/client 类型：本包源码使用 import.meta.env.DEV
 * （Select searchable 的非文本 children 开发警告），而消费方 tsc 会把包内
 * .ts 源文件纳入类型检查——从这里把 ImportMeta 类型带进对方程序，消费方
 * 无需自行配置（模板另配有标准 vite-env.d.ts，双保险）。
 */

// 基础组件
export { Button } from './components/ui/Button'
export type { ButtonVariant, ButtonSize } from './components/ui/Button'
export { IconButton } from './components/ui/IconButton'
export type { IconButtonVariant, IconButtonSize } from './components/ui/IconButton'
export { Input } from './components/ui/Input'
export { Textarea } from './components/ui/Textarea'
export { FileUpload } from './components/ui/FileUpload'
export type {
  FileUploadProps,
  FileUploadLabels,
  FileUploadRejection,
  FileUploadError,
  FileUploadErrorCode,
} from './components/ui/FileUpload'
export { InlineCode } from './components/ui/InlineCode'
export type { InlineCodeProps } from './components/ui/InlineCode'
export { Select, SelectItem } from './components/ui/Select'
export { MultiSelect } from './components/ui/MultiSelect'
export type { MultiSelectOption } from './components/ui/MultiSelect'
export { RadioGroup, RadioGroupItem } from './components/ui/RadioGroup'
export { AppDialog } from './components/ui/Dialog'
export { DatePicker, CalendarPanel, WEEKDAY_LABELS } from './components/ui/DatePicker'
export type {
  DatePickerProps,
  CalendarPanelProps,
  CalendarDayInfo,
  YearMonth,
} from './components/ui/DatePicker'
export { DateTimePicker } from './components/ui/DateTimePicker'
export { Tooltip, TooltipProvider } from './components/ui/Tooltip'
export { Dot } from './components/ui/Dot'
export { StatusDot } from './components/ui/StatusDot'
export type { StatusDotState } from './components/ui/StatusDot'
export { Banner } from './components/ui/Banner'
export type { BannerTone } from './components/ui/Banner'

// 看板组件（0.2.0 起）：数据看板刚需件，API 同样受控优先、语义 token 取色
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './components/ui/Card'
export { Tabs, TabsList, TabsTrigger, TabsContent } from './components/ui/Tabs'
export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './components/ui/Table'
export type { TableSort } from './components/ui/Table'
export { Badge } from './components/ui/Badge'
export type { BadgeVariant } from './components/ui/Badge'
export { Switch } from './components/ui/Switch'
export { Checkbox } from './components/ui/Checkbox'

// 数据视图（列表页三件套 + 条件条/页面头，0.3.0 起）：建在 Table/Badge 之上的组装件
export { DataTable } from './components/ui/DataTable'
export type { DataTableDensity } from './components/ui/DataTableLayout'
export type { DataTableEdit } from './components/ui/DataTableEdit'
export type { DataTableVirtualOptions } from './components/ui/DataTableVirtual'
export type { DataTableFilters } from './components/ui/DataTableControls'
export type {
  Column,
  DataTableClientProps,
  DataTablePagination,
  DataTableProps,
  DataTableRowSelection,
  DataTableToolbarContext,
} from './components/ui/DataTable'
export { Pagination } from './components/ui/Pagination'
export type { PaginationLabels } from './components/ui/Pagination'
export { EmptyState } from './components/ui/EmptyState'
export { FormField } from './components/ui/FormField'
export { PageHeader } from './components/ui/PageHeader'
export { FilterBar } from './components/ui/FilterBar'
export type { FilterBarLabels } from './components/ui/FilterBar'

// 通用交互与版式（0.4.0 起，自 wenjin 反哺）：导航行 / 折叠面板 / 主题切换 / 分栏 / JSON / diff
export { NavItem } from './components/ui/NavItem'
export type { NavItemProps } from './components/ui/NavItem'
export { Disclosure } from './components/ui/Disclosure'
export type { DisclosureProps } from './components/ui/Disclosure'
export { ThemeToggle } from './components/ui/ThemeToggle'
export type { ThemeToggleLabels } from './components/ui/ThemeToggle'
export { SegmentedControl, SegmentedControlItem } from './components/ui/SegmentedControl'
export type {
  SegmentedControlProps,
  SegmentedControlItemProps,
} from './components/ui/SegmentedControl'
export { SplitPane } from './components/ui/SplitPane'
export type { SplitPaneProps } from './components/ui/SplitPane'
export { JsonView } from './components/ui/JsonView'
export type { JsonViewProps } from './components/ui/JsonView'
export { DiffView, MAX_RENDER_LINES } from './components/ui/DiffView'
export type { DiffViewProps } from './components/ui/DiffView'

// 聊天流式状态机（0.6.0 起，自 zhiyu 反哺；0.11.0 起改为有序 parts 模型）：纯 reducer，消费方自接 store 与 50ms 调度
export { createChatStreamReducer } from './chat/streamReducer'
export type {
  ToolCallStatus,
  ChatPart,
  TextPart,
  ReasoningPart,
  ToolPart,
  ChatStreamEvent,
  ChatStreamState,
  ChatStreamMap,
} from './chat/streamReducer'
export { groupChatParts } from './chat/groupChatParts'
export type { ChatPartGroup } from './chat/groupChatParts'

// 聊天 Markdown 渲染（0.6.0 起，自 zhiyu 反哺）
export { Markdown } from './components/ui/Markdown'
export type { MarkdownProps } from './components/ui/Markdown'

// 聊天输入件（0.6.0 起，自 zhiyu 反哺）：受控，流式对话场景
export { ChatComposer } from './components/ui/ChatComposer'
export type { ChatComposerProps, ChatComposerLabels } from './components/ui/ChatComposer'

// 聊天通用件（0.6.0 起，自 zhiyu 反哺）：跟随滚动 hook
export { useStickToBottom, isNearBottom } from './hooks/useStickToBottom'
export type { UseStickToBottomOptions, StickToBottomApi } from './hooks/useStickToBottom'

// AI Agent 引用来源（可折叠来源列表 + URL 白名单纯函数）
export { Sources } from './components/ui/Sources'
export type { SourceItem, SourcesLabels, SourcesProps } from './components/ui/Sources'
export { safeHref } from './utils/url'

// AI Agent 行内引用气泡（复用 SourceItem + Radix Popover）
export { InlineCitation } from './components/ui/InlineCitation'
export type { InlineCitationLabels, InlineCitationProps } from './components/ui/InlineCitation'

// AI Agent 工具调用卡（status 直接共用 src/chat/streamReducer 的 ToolCallStatus）
export { ToolCall } from './components/ui/ToolCall'
export type { ToolCallProps, ToolCallLabels } from './components/ui/ToolCall'

// AI Agent 思考过程折叠块
export { Reasoning } from './components/ui/Reasoning'
export type { ReasoningProps, ReasoningLabels } from './components/ui/Reasoning'

// AI Agent 消息壳与滚动列表壳
export { Message } from './components/ui/Message'
export type { MessageProps } from './components/ui/Message'
export { MessageList } from './components/ui/MessageList'
export type { MessageListProps, MessageListLabels } from './components/ui/MessageList'

// AI Agent 人工审批与回执卡
export { ApprovalCard } from './components/ui/ApprovalCard'
export type {
  ApprovalCardProps,
  ApprovalCardLabels,
  ApprovalStatus,
} from './components/ui/ApprovalCard'

// AI Agent 计划/步骤列表
export { AgentSteps } from './components/ui/AgentSteps'
export type {
  AgentStepsProps,
  AgentStepsLabels,
  AgentStepItem,
  AgentStepStatus,
} from './components/ui/AgentSteps'

// 精度敏感输入（货币/计量）：Decimal 归一化，受控
export { MoneyInput } from './components/ui/MoneyInput'
export { QuantityInput } from './components/ui/QuantityInput'

// 全局 Provider（挂在应用根部）与对应 hook
export { ConfirmProvider, useConfirm } from './components/ui/ConfirmProvider'
export type { ConfirmOptions } from './components/ui/ConfirmProvider'
export { ToastProvider, useToast } from './components/ui/ToastProvider'
export type { ToastApi, ToastOptions, ToastPosition } from './components/ui/ToastProvider'

// 图标（37 个线性描边图标，stroke 1.4 / currentColor）
export * from './icons'

// 主题
export {
  useTheme,
  setTheme,
  DEFAULT_THEME_STORAGE_KEY,
  type ThemeSetting,
} from './theme/useTheme'
export { applyStoredTheme } from './theme/applyStoredTheme'
export { THEME_PALETTES } from './theme/palettes'
export type { ThemeActivePalette, ThemePalette } from './theme/palettes'
export { CustomPaletteDialog } from './components/ui/CustomPaletteDialog'
export type {
  CustomPaletteDialogLabels,
  CustomPaletteDialogProps,
} from './components/ui/CustomPaletteDialog'
export { ThemePaletteSelect } from './components/ui/ThemePaletteSelect'
export type {
  ThemePaletteSelectLabels,
  ThemePaletteSelectProps,
} from './components/ui/ThemePaletteSelect'
export {
  DEFAULT_CUSTOM_PALETTES,
  resolveCustomPalette,
} from './theme/customPalette'
export type {
  CustomPaletteColors,
  ThemePaletteMode,
} from './theme/customPalette'
export { useThemePalette } from './theme/useThemePalette'

// 日期纯函数工具（本地时区，形状 'yyyy-MM-dd' / 'yyyy-MM-ddTHH:mm'）
export {
  pad2,
  toDateInput,
  daysInMonth,
  parseDateInput,
  todayInput,
  buildMonthMatrix,
  parseDateTimeInput,
  toMinutePrecision,
  addDaysInput,
  addMonthsInput,
  addYearsInput,
  dayOfWeekInput,
  startOfWeekInput,
  endOfWeekInput,
  addMinutes,
  presetRange,
} from './utils/date'
export type { YearMonthDay, MonthCell, DateTimeParts } from './utils/date'

// 日期选择状态机与 Matcher（range / multiple / disabledDates / modifiers）
export {
  EMPTY_RANGE,
  addToRange,
  isInRange,
  getRangePosition,
  toggleDate,
} from './utils/dateSelection'
export type { DateRange, RangePosition } from './utils/dateSelection'
export { matchesDate } from './utils/dateMatcher'
export type { DateMatcher, DateMatcherObject } from './utils/dateMatcher'

// 行级 diff 纯函数（零依赖 LCS）
export { diffLines } from './utils/diff'
export type { DiffLine, DiffResult } from './utils/diff'

// 类名拼接
export { cn } from './cn'
