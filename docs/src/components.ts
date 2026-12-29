import { createElement, lazy, type ComponentType } from 'react'
import { ComponentExample, ExampleUnavailable } from './ComponentExample'

const examples = import.meta.glob<{ default: ComponentType }>('./examples/*Example.tsx')
const sources = import.meta.glob<string>('./examples/*Example.tsx', { query: '?raw', import: 'default' })

function page(slug: string, title: string, description: string) {
  const path = `./examples/${title}Example.tsx`
  const Example = lazy(async () => {
    try {
      const [example, source] = await Promise.all([examples[path](), sources[path]()])
      return { default: () => createElement(ComponentExample, { Demo: example.default, source }) }
    } catch {
      return { default: ExampleUnavailable }
    }
  })

  return { slug, title, description, Example }
}

export const groups = [
  {
    title: '基础',
    pages: [
      page('button', 'Button', '触发操作。通过不同样式区分主要动作、次要动作和危险操作。'),
      page('icon-button', 'IconButton', '为紧凑的图标操作提供按钮、无障碍名称和可选提示。'),
      page('icons', 'Icons', '浏览公开的描边图标，按导出名称找到需要的图标。'),
      page('inline-code', 'InlineCode', '在正文里标记命令、按键和短代码。'),
    ],
  },
  {
    title: '表单',
    pages: [
      page('input', 'Input', '接收单行内容，支持原生输入属性和受控值。'),
      page('textarea', 'Textarea', '输入多行内容，有常规和紧凑形态。'),
      page('select', 'Select', '从选项中选择一个值。选项较多时，可以开启搜索。'),
      page('multi-select', 'MultiSelect', '从可搜索的选项中选择多个值。'),
      page('radio-group', 'RadioGroup', '从一组始终可见的选项中选择一个值。'),
      page('date-picker', 'DatePicker', '从弹层选择单个日期、范围或多个日期，也可用 CalendarPanel 将日历嵌入页面。'),
      page('date-time-picker', 'DateTimePicker', '在一个弹层里选择日期和时刻。'),
      page('switch', 'Switch', '用开关即时启用或停用一项设置。'),
      page('checkbox', 'Checkbox', '用复选框表示已选、未选和部分选中。'),
      page('form-field', 'FormField', '将表单控件和对应的标签、提示或错误信息放在一起。'),
      page('filter-bar', 'FilterBar', '将筛选选项和重置操作组织在一条工具栏中。'),
      page('money-input', 'MoneyInput', '输入金额，并在失焦时归一化小数精度。'),
      page('quantity-input', 'QuantityInput', '输入带小数的数量，并在失焦时归一化精度。'),
      page('file-upload', 'FileUpload', '选择或拖入文件，校验类型、大小与数量并展示拒绝原因；传输由调用方通过 File[] 自行完成。'),
    ],
  },
  {
    title: '反馈',
    pages: [
      page('app-dialog', 'AppDialog', '在当前页面上打开对话框，用于补充信息或确认操作。'),
      page('tooltip', 'Tooltip', '悬停或键盘聚焦时补充说明。'),
      page('dot', 'Dot', '在名称旁用小圆点标记未读或提醒。'),
      page('status-dot', 'StatusDot', '用圆点和无障碍标签标识状态。'),
      page('banner', 'Banner', '在页面中持续显示信息、警告或错误通知。'),
      page('confirm-provider', 'ConfirmProvider', '通过 useConfirm 打开确认弹窗，并处理确认或取消。'),
      page('toast-provider', 'ToastProvider', '通过 useToast 显示可展开的消息堆叠，支持撤销操作和异步结果反馈。'),
      page('empty-state', 'EmptyState', '提示列表暂无内容，并给出后续操作入口。'),
    ],
  },
  {
    title: '数据展示',
    pages: [
      page('data-table', 'DataTable', '支持搜索筛选、排序分页、跨页选择、固定表头与列、密度切换、详情展开、列偏好、多列排序、多级表头、树形、分组汇总、虚拟滚动与单元格编辑。'),
      page('table', 'Table', '使用语义化表格子组件构建自定义表格和排序表头。'),
      page('badge', 'Badge', '用文字和语义颜色标识类别、阶段或状态。'),
      page('pagination', 'Pagination', '切换列表页码和每页条数。'),
      page('json-view', 'JsonView', '以可滚动的代码面板查看结构化数据。'),
      page('diff-view', 'DiffView', '逐行对比文本，标出新增和删除内容。'),
    ],
  },
  {
    title: '导航与布局',
    pages: [
      page('card', 'Card', '使用标题、正文和底部操作组织面板。'),
      page('tabs', 'Tabs', '在共享空间里切换不同内容面板。'),
      page('page-header', 'PageHeader', '组织页面标题、说明和操作。'),
      page('nav-item', 'NavItem', '构建带图标和当前项状态的导航列表。'),
      page('disclosure', 'Disclosure', '按需展开详情，折叠时保留概要。'),
      page('theme-toggle', 'ThemeToggle', '在浅色、深色和跟随系统之间切换，预览与站点主题同步。'),
      page('theme-palette-select', 'ThemePaletteSelect', '预设配色下拉与自定义配色编辑一体入口（示例与页头共享存储实时联动）。'),
      page('custom-palette-dialog', 'CustomPaletteDialog', '受控自定义配色编辑弹层：浅深色独立草稿、对比度校验与局部预览。'),
      page('segmented-control', 'SegmentedControl', '在短选项中选择一个值，可用方向键切换。'),
      page('split-pane', 'SplitPane', '拖动分隔线或用键盘调整左右分栏的宽度。'),
    ],
  },
  {
    title: '内容与聊天',
    pages: [
      page('markdown', 'Markdown', '渲染 Markdown、表格和高亮代码。运行 pnpm add highlight.js 安装示例使用的高亮主题。'),
      page('chat-composer', 'ChatComposer', '发送文字或单独发送附件，演示附件增删和停止生成。'),
      page('sources', 'Sources', '展示 RAG / 搜索回答的参考来源，可对模型生成的链接做 URL 白名单过滤。'),
      page('inline-citation', 'InlineCitation', '行内引用气泡：支持正文 [n] 锚点自动替换、多来源合并展示与 URL 白名单降级。'),
      page('tool-call', 'ToolCall', '展示 AI Agent 的工具调用状态、流式参数片段、入参出参与自定义结果区。'),
      page('reasoning', 'Reasoning', '展示 AI Agent 的思考过程折叠块，支持流式自动展开、延迟收起与耗时展示。'),
      page('message', 'Message', '消息壳：user 靠右气泡、assistant 通栏、system 弱提示，带 header 与 actions 插槽。'),
      page('message-list', 'MessageList', '消息列表滚动壳：自动跟随流式追加，未贴底时悬浮「回到底部」按钮。'),
      page('approval-card', 'ApprovalCard', '展示 AI Agent 的人工审批请求与回执态，支持允许、总是允许与拒绝。'),
      page('agent-steps', 'AgentSteps', '展示 AI Agent 的执行计划与步骤状态，含进度条与 maxVisible 折叠。'),
      page('agent-chat', 'AgentChat', '全链路 ReAct 示例：思考 → 工具 → 人工审批 → Markdown → 引用，由有序 parts 状态机驱动。'),
    ],
  },
]

export const componentPages = groups.flatMap(({ pages }) => pages)

export function componentHref(slug: string) {
  return `#/components/${slug}`
}
