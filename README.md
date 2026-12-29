# @non/ui

通用 React UI 基础件包：语义设计令牌（浅色、深色与配色预设）+ 薄封装组件套件，抽离自
work-dispatcher 前端沉淀。**源码直出**（ship TS 源码，不做 dist 构建）——所有消费方
均为 Vite，编译发生在下游；Tailwind v4 通过 `@source` 直接扫描包内类名。

- React 19 · TypeScript strict · Tailwind CSS v4（CSS-first，无 tailwind.config.js）
- 组件测试随包迁移（Vitest + Testing Library，`pnpm test` 全量运行）

## 安装

```bash
# 默认跟随主分支（组件文档站从 master 发布）
pnpm add @non/ui@github:Nondirectional/non-ui-kit-react#master

# 本地联调：指向包含自定义配色接口的 checkout
pnpm add @non/ui@link:../non-ui-kit-react
```

> 自定义配色接口（`saveCustomPalette`、`activePalettes` 等）需要包含该功能的提交或 tag。
> 包通过 git tag 分发，不发 npm registry；依赖 React 19（peerDependencies），消费方需自备
> `react` / `react-dom`。
>
> `link:` 直接读取源目录；若改用 `file:`，pnpm 做的是安装时快照（硬链接副本），
> 且不感知源目录内容变化——改包后消费方需 `rm -rf node_modules && pnpm install` 强制刷新。

## 消费方两处必配（缺一组件即裸奔/无样式）

1. **vite.config.ts** —— 阻止 Vite 预打包包内 TS 源码，并固定其运行时依赖为预打包单实例：

   ```ts
   export default defineConfig({
     // ...
     optimizeDeps: {
       exclude: ['@non/ui'],
       include: [
         '@radix-ui/react-dialog',
         '@radix-ui/react-dropdown-menu',
         '@radix-ui/react-popover',
         '@radix-ui/react-select',
         '@radix-ui/react-slot',
         '@radix-ui/react-switch',
         '@radix-ui/react-tabs',
         '@radix-ui/react-tooltip',
         'react-remove-scroll',
       ],
     },
     resolve: { dedupe: ['react', 'react-dom'] },
   })
   ```

   `optimizeDeps.exclude` 与 `include` 成对出现；应用若直接 import 了其中某个 Radix 包，
   缺少 `include` 会双实例加载，导致 Radix DismissableLayer 层栈协调断裂、dialog 内弹层不可点。
   这套配置只负责组件样式与依赖单例。需要首屏提前恢复明暗和配色时，再按下方「主题配色」
   加入 `themePreloadPlugin`；它不影响组件样式是否生效。

2. **index.css** —— 引入令牌 + 让 Tailwind v4 扫描包内类名：

   ```css
   @import 'tailwindcss';
   @import '@non/ui/tokens.css';               /* 语义令牌 + @custom-variant dark + 组件配套全局 CSS */
   @source '../node_modules/@non/ui/src';      /* 遗漏此行：组件类名不会被生成，样式丢失 */
   ```

   `@source` 的路径相对 index.css 所在目录（通常 `src/`）。

另建议在 index.css 的 `@layer base` 里放置应用基础样式（`html { color-scheme }` 与
`body` 字号/背景/前景）——tokens.css 刻意不含这部分，见模板 `template/src/index.css`
的现成示例。

主题与配色的首屏恢复属于可选增强，只在需要避免白闪时接入，见下方「主题配色」；
它不影响组件样式是否生效。

### 可选第三处（使用 `Markdown` 时）

`Markdown` 的排版样式不随 JS 走，需额外引入 CSS 子路径（顺序在 `tokens.css` 之后、
highlight.js 主题之前），并自引一个 highlight.js 主题：

```css
@import 'tailwindcss';
@import '@non/ui/tokens.css';
@import '@non/ui/markdown.css';                 /* Markdown 正文排版 + 流式光标 */
@import 'highlight.js/styles/github-dark.css';  /* highlight.js 主题，任选其一 */
@source '../node_modules/@non/ui/src';
```

Vite 消费方另需把 `react-markdown` / `remark-gfm` / `rehype-highlight` 加入
`optimizeDeps.include` 与 `resolve.dedupe`（`react-markdown` 的 peer 是 React，漏 dedupe
会从 kit 的 pnpm store 解析并内联第二份 React → 白屏）。

## 主题配色

`tokens.css` 内置默认紫（`default`）、海蓝（`ocean`）、松绿（`pine`）和暖橙（`amber`）。
每套有浅色和深色色值，随页面背景、表面、文字、边框和强调色一起应用。使用原有样式入口即可。
固定配色可直接设置在 `<html>`，例如 `<html data-palette-light="ocean" data-palette-dark="pine">`。
`.dark` 决定当前使用深色配色。把属性放在 `<html>` 上，挂到 `body` 的组件弹层也会继承。

交互式设置可以直接用内置控件 `ThemePaletteSelect`（预设下拉 + 自定义编辑入口一体）或
`CustomPaletteDialog`（独立受控弹层），也可以只用 `useTheme` / `useThemePalette` 自由组合。

使用内置控件：

```tsx
import { ThemePaletteSelect, ThemeToggle } from '@non/ui'

const modeKey = 'my-app-mode'
const paletteKey = 'my-app-palettes'

export function AppearanceBar() {
  return (
    <>
      <ThemeToggle storageKey={modeKey} />
      <ThemePaletteSelect themeStorageKey={modeKey} paletteStorageKey={paletteKey} />
    </>
  )
}
```

- 默认存储键分别为 `'theme'` 和 `'theme-palettes'`，可省略两个 key prop 直接使用默认键。
- 单独放「自定义配色」弹层时，用受控 `<CustomPaletteDialog open={open} onOpenChange={setOpen} initialMode={resolvedTheme} storageKey={paletteKey} />`：每次打开都会恢复各组最后已保存的颜色（丢弃上次未保存草稿，无需传 `key`），关闭后焦点还给打开者；`labels` 可覆盖默认简体中文文案。
- **同一页面多处挂载时务必传相同的存储键**：`<html>.dark` 与 `<html>` 上的 `data-palette-*` 是全局单载体；同 key 的多个实例会通过内部 store 实时同步，不同 key 挂载时则会互相覆盖根属性。刷新首屏恢复使用的键须与这里传入的键一致（见下方首屏恢复说明）。

需要完全自定义布局（如原生 select 或设置列表行）时，用 `useTheme` 读取当前生效的明暗，再用 `useThemePalette` 为浅色和深色分别选择内置预设或保存自定义配色：

```tsx
import {
  THEME_PALETTES,
  ThemeToggle,
  useTheme,
  useThemePalette,
  type CustomPaletteColors,
  type ThemePaletteMode,
} from '@non/ui'

const modeKey = 'my-app-mode'
const paletteKey = 'my-app-palettes'
const labels = { default: '默认紫', ocean: '海蓝', pine: '松绿', amber: '暖橙' }
const customColors: Record<ThemePaletteMode, CustomPaletteColors> = {
  light: { accent: '#6B21A8', background: '#F8F1FE', surface: '#FFFFFF' },
  dark: { accent: '#C084FC', background: '#1E1B2E', surface: '#2A2438' },
}

export function AppearanceSettings() {
  const { resolvedTheme } = useTheme(modeKey)
  const {
    activePalettes,
    customPalettes,
    saveCustomPalette,
    setPalette,
    activateCustomPalette,
  } = useThemePalette(paletteKey)

  function selectPalette(value: string) {
    if (value === 'custom') {
      activateCustomPalette(resolvedTheme)
      return
    }
    const palette = THEME_PALETTES.find((candidate) => candidate === value)
    if (palette) setPalette(resolvedTheme, palette)
  }

  function saveCustom() {
    const result = saveCustomPalette(resolvedTheme, customColors[resolvedTheme])
    if (!result.ok) {
      console.error(result.issues)
    }
  }

  return (
    <div>
      <ThemeToggle storageKey={modeKey} />
      <label>
        {resolvedTheme === 'light' ? '浅色配色' : '深色配色'}
        <select
          value={activePalettes[resolvedTheme]}
          onChange={(event) => selectPalette(event.currentTarget.value)}
        >
          {THEME_PALETTES.map((id) => (
            <option key={id} value={id}>{labels[id]}</option>
          ))}
          {customPalettes[resolvedTheme] && <option value="custom">自定义</option>}
        </select>
      </label>
      <button type="button" onClick={saveCustom}>保存自定义配色</button>
    </div>
  )
}
```

`palettes` 和 `setPalette` 继续管理浅色、深色各自记住的内置预设；`activePalettes` 给出实际生效项
（内置预设 ID 或 `'custom'`），`customPalettes` 保存每个模式已经提交的自定义颜色。
`saveCustomPalette(mode, { accent, background, surface })` 一次完成校验、保存并启用当前模式的
自定义配色；`result.ok` 为 `false` 时，`result.issues` 列出涉及的字段和原因；`result.persisted`
为 `false` 时表示浏览器存储不可写，仅当前页面生效。`activateCustomPalette(mode)` 可重新启用已经
保存的自定义配色；选择内置预设会停用该组自定义，但保留已保存色值。

上文内置控件默认使用 `theme` 和 `theme-palettes`，下面手写 hook 示例使用独立键
`my-app-mode` 和 `my-app-palettes`；若改用默认键，可省略 `useTheme` / `useThemePalette` 的参数，
并把 Vite 配置中 `preloadDriver` 的两个键改为 `theme` 和 `theme-palettes`。`theme-palettes`
保留 `light` / `dark` 两个预设 ID，并可选保存每组自定义颜色和启用状态，旧版只含预设 ID 的数据直接兼容。

### 首屏恢复（可选，避免白闪）

仅使用组件样式时不需要这一步。若希望浏览器在应用 JavaScript 加载前就恢复明暗、内置预设和已启用的
自定义配色，把下面的 `themePreloadPlugin` 加入 `vite.config.ts`。它只负责首屏恢复，不参与组件样式生成；
完整配置针对 Vite 8，使用 `rolldownOptions`：

```ts
import { fileURLToPath } from 'node:url'
import { build, defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const preloadId = 'virtual:non-ui-theme-preload'
const preloadDriver = [
  "import { applyStoredPalettes, applyStoredTheme } from '@non/ui/theme/preload'",
  "applyStoredTheme('my-app-mode')",
  "applyStoredPalettes('my-app-palettes')",
].join('\n')

async function bundlePreload(mode: 'development' | 'production') {
  const result = await build({
    configFile: false,
    root: projectRoot,
    mode,
    logLevel: 'silent',
    plugins: [{
      name: 'non-ui-theme-preload-driver',
      resolveId(id) {
        return id === preloadId ? preloadId : null
      },
      load(id) {
        return id === preloadId ? preloadDriver : null
      },
    }],
    build: {
      write: false,
      copyPublicDir: false,
      rolldownOptions: {
        input: preloadId,
        output: { format: 'iife', entryFileNames: 'theme-preload.js' },
      },
    },
  })
  const outputs = Array.isArray(result) ? result : [result]
  const files = outputs.flatMap((output) => ('output' in output ? output.output : []))
  const [file] = files
  if (
    files.length !== 1 ||
    file?.type !== 'chunk' ||
    file.imports.length > 0 ||
    file.dynamicImports.length > 0
  ) {
    throw new Error('@non/ui/theme/preload 必须打包为单个经典脚本')
  }
  return file.code.replace(/<\/script/gi, '<\\/script')
}

function themePreloadPlugin(): Plugin {
  let command: 'build' | 'serve' | undefined
  let buildPreload: Promise<string> | undefined
  return {
    name: 'non-ui-theme-preload-html',
    configResolved(config) {
      command = config.command
    },
    transformIndexHtml: {
      order: 'pre',
      async handler() {
        const code = command === 'build'
          ? await (buildPreload ??= bundlePreload('production'))
          : await bundlePreload('development')
        return [{ tag: 'script', children: code, injectTo: 'head' }]
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), themePreloadPlugin()],
  optimizeDeps: {
    exclude: ['@non/ui'],
    include: [
      '@non/ui > react-markdown',
      '@non/ui > rehype-highlight',
      '@non/ui > remark-gfm',
    ],
  },
  resolve: { dedupe: ['react', 'react-dom'] },
})
```

插件在开发时每次 HTML 请求重新打包，编辑链接的组件库源码后刷新即可生效；生产构建只打包一次。
它把 `@non/ui/theme/preload` 的 `applyStoredTheme` 与 `applyStoredPalettes` 打成单个 IIFE 经典脚本，
由 Vite 的 `transformIndexHtml` 放到 `<head>` 中应用模块之前。存储不可用或数据损坏时，脚本回退到与
运行时一致的内置预设；挂到 `body` 的弹层继承根元素上的配色变量。在应用样式中用
`body { background: var(--bg); color: var(--fg); }` 让页面底色和文字继承令牌。

## 组件清单

| 导出 | 说明 |
|---|---|
| `Button` | 全部文本按钮：5 variant × 2 size，`loading` 态；icon-only 按钮不走它 |
| `IconButton` | icon-only 按钮：`aria-label` 必填、ghost/active/danger 三变体、sm/md 两尺寸、可选 `tooltip` |
| `NavItem` | 导航行：active 态 `bg-accent-soft text-accent` + `aria-current="page"`、图标槽 |
| `Disclosure` | 原生 details/summary 折叠面板：`summary` + `actions` 槽、plain/card 变体、受控/非受控 |
| `ThemeToggle` | 主题三态切换按钮（浅色→深色→跟随系统循环），`labels` 可覆盖 |
| `ThemePaletteSelect` | 主题配色一体选择器（内置预设下拉 + 编辑自定义入口 + 存储提示 + 内置 `CustomPaletteDialog`；`themeStorageKey`/`paletteStorageKey` 可配，`labels` 可覆盖） |
| `CustomPaletteDialog` | 受控自定义配色编辑弹层（`open`/`onOpenChange`；浅色/深色独立草稿与对比度校验、局部预览、每次重开自动丢弃未保存草稿并归还焦点） |
| `SegmentedControl` / `SegmentedControlItem` | 分段单选器（Radix RadioGroup 薄封装，受控 `value`/`onValueChange`，←/→ 漫游即选）：容器 sidebar 内凹底 + 选中 surface 凸起描边药丸；段支持图标+文案 / 纯文案 / 纯图标（纯图标须 `aria-label`）。**切内容用 `Tabs`，选一个取值用本件** |
| `SplitPane` | 可拖拽左右分栏：pointer capture + 键盘调整、ratio 钳制、`role="separator"` |
| `JsonView` | 只读 JSON 查看块：label/tag + 等宽 pre 可滚动、序列化失败降级 |
| `DiffView` | 行级 diff 渲染（红删/绿增），默认最多 300 行；算法见 `diffLines` |
| `Markdown` | Markdown 渲染（GFM + 代码高亮 + `streaming` 光标；可选 `citations` 自动把正文 `[n]` 替换为 `InlineCitation`，跳过代码与链接）；样式需 `@import '@non/ui/markdown.css'` |
| `ChatComposer` | 聊天输入件（受控 textarea + 框内右下角圆形发送/停止按钮，Enter 提交 / Shift+Enter 换行 / IME 不提交；0.8.0 起 2–5 行自适应、框内图标按钮；0.9.0 起框内 accessory 插槽；0.10.0 起 attachments 附件区、onPaste/onDrop 透传、accessoryWidth）。有可发送附件时传 `hasAttachments={true}`，空白正文也可提交，触发 `onSubmit('')` |
| `useStickToBottom` / `isNearBottom` | 消息列表跟随滚动 hook（距底 < threshold 跟随，自动跟随默认 `behavior='auto'`，`stick(behavior?)` 强制贴底，`onStuckChange` 提供响应式跟随态） |
| `Message` | 消息壳（`from` user/assistant/system；user 靠右限宽气泡、assistant 通栏、system 弱提示；`header`/`actions` 插槽） |
| `MessageList` | 消息列表滚动壳（`role="log"`、`empty` 空态、未贴底时悬浮「回到底部」按钮并 `stick('smooth')`） |
| `ApprovalCard` | HITL 人工审批与回执卡（状态对齐 `ToolCallStatus` 子集；request 按钮组 / 回执态防重复点击；用户点击后焦点回到回执，外部状态变化不抢焦点） |
| `AgentSteps` | 计划/步骤列表（5 态显式 status 数组 + 进度条排除 cancelled；`maxVisible` 折叠其余步骤） |
| `createChatStreamReducer` | 聊天流式状态机纯 reducer（有序 `parts` + 6 态 `ToolCallStatus`，delta 进 pending、50ms flush 调度由消费方持有，tool/done/error 前先冲刷 pending） |
| `groupChatParts` | `ChatPart` 连续相邻分组纯函数（reasoning / tool 分组并汇总 `active` / `hasError`） |
| `Sources` | 引用来源折叠列表（`SourceItem` + `safeHref` URL 白名单；受控 `open`/非受控 `defaultOpen`，非法链接降级纯文本不渲染 `<a>`） |
| `InlineCitation` | 行内引用气泡（复用 `SourceItem` + Radix Popover；文案 `label` > `index` 序号 > 域名/标题，多来源 `+N`；URL 白名单降级，受控 `open`/非受控 `defaultOpen`） |
| `ToolCall` | 工具调用卡（复用 `ToolCallStatus` 6 态徽标与中文文案；流式 `inputText` 原样展示，`input`/`output` 走 `JsonView`，支持 `children` 自定义结果区） |
| `Reasoning` | 思考过程折叠块（流式自动展开/延迟收起、用户操作优先；受控 `open` 只发 `onOpenChange` 请求，支持耗时展示与 `labels` 覆盖） |
| `safeHref` | URL 白名单纯函数：仅放行 `http:`/`https:`/`mailto:` 与站内相对路径，拦截 `javascript:`/`data:` 等协议 |
| `Input` / `Textarea` | 原生 input / textarea 薄封装（forwardRef，className 只追加布局类） |
| `Checkbox` | Radix Checkbox 薄封装（受控 `checked`/`onCheckedChange`，含 `indeterminate`） |
| `RadioGroup` / `RadioGroupItem` | Radix RadioGroup 封装（受控 `value`/`onValueChange`，点击已选项不触发），默认纵向堆叠 |
| `MoneyInput` / `QuantityInput` | 精度敏感输入（Decimal 失焦/回车归一化小数位、非法字符过滤）：`MoneyInput` 默认 2 位小数、默认不允许负数（可传 `allowNegative` 开启），`QuantityInput` 默认 4 位小数不允许负数 |
| `FileUpload` | 文件选择/拖拽 UI 组件（参考 react-dropzone，零上传传输与零新依赖）：点击/键盘/拖拽、`accept` / `maxSize` / `maxFiles` / `validator`、拒绝原因与自定义提示、已选列表与移除、受控 `value` + 非受控 `defaultValue`、`onDrop(accepted, rejections)` |
| `InlineCode` | 行内代码 chip（soft 底 + 等宽字体 + 紧凑圆角），用于提示文案中的命令/键名 |
| `Select` / `SelectItem` | Radix Select 封装（受控 value、`''`=未选、`width` full/auto、`searchable` 可过滤弹层） |
| `MultiSelect` | Radix DropdownMenu 多选封装（`options` + `value: string[]`、预览截断、`searchable`） |
| `FormField` | 表单字段包裹件（`label[htmlFor]` + 可选必填星号 + 控件 + 错误/提示；`error` 存在时取代提示并以 `role=alert` 展示） |
| `AppDialog` | 统一对话框壳（overlay + 面板 + 标题行 + 关闭钮 + footer 槽位）；`width` 档 `sm`/`md`/`lg`（封顶 384/448/512px）、`xl`（0.7.0 起，≈80vw、上限 1440px，适合宽表 / 多列明细） |
| `DatePicker` / `CalendarPanel` | 自建周一起始月历（Radix Popover 弹层），`mode` single / range / multiple，`value` `'yyyy-MM-dd'`（range `{from,to}`、multiple `string[]`），`clearable` / `min` / `max` / `disabledDates` / `hiddenDates` / `modifiers` / `renderDay` / `footer` / `captionLayout`；标准 grid ARIA + 方向键/PageUp/PageDown/Home/End 键盘导航 |
| `DateTimePicker` | 月历 + 时/分输入行，value `'yyyy-MM-ddTHH:mm'`，缺省时刻 09:00 |
| `Tooltip` / `TooltipProvider` | Radix Tooltip 封装（反色气泡 `bg-fg text-bg`，z-[70]） |
| `ConfirmProvider` / `useConfirm` | 全局确认弹窗，`await confirm({ title, danger? }) → boolean` |
| `ToastProvider` / `useToast` | 六种位置的消息堆叠，支持横滑关闭、操作按钮和异步结果反馈（z-[60]） |
| `Dot` | 8px 状态圆点徽标（`inline-block`，带 sr-only 标签） |
| `Card` / `CardHeader` … | 面板容器套件：KPI 卡与面板统一皮肤，`variant="highlight"` accent 左边框强调 |
| `Tabs` / `TabsList` … | Radix Tabs 薄封装（受控 `value`，分段控件形态，图表粒度切换） |
| `Table` / `TableHead` … | 语义表格封装 + 受控表头排序（`sort` + `onSortChange`：同列翻转、新列默认降序） |
| `DataTable` | 泛型数据表格（TanStack Table v9）：默认受控 + `mode="client"` 本地模式，支持筛选排序分页、跨页选择、固定表头/列与密度、列显隐/调宽/排序记忆、多列排序、多级表头、树形与分组汇总、虚拟滚动及单元格编辑（完整参数见 `llms.txt`） |
| `Pagination` | 分页条（受控 `page`/`pageSize`/`total` + `onChange`）：窗口页码、切每页条数回第 1 页、首尾页禁用、`labels` 可覆盖 |
| `EmptyState` | 空态占位（默认 `IconInbox` 可注入 `icon`，`title` + 可选 `description` + 可选 `action` 动作槽居中纵排） |
| `PageHeader` | 页面头版式（左 `title` + `description` / 右 `actions` 动作槽两端对齐、窄屏换行） |
| `FilterBar` | 查询条件条（`<form>` 容器 + 重置/查询按钮）：回车或点查询触发 `onSearch`，重置不提交，文案可经 `labels` 覆盖 |
| `Badge` | 语义色胶囊徽章（5 变体 soft 底查表，`dot` 前置状态点） |
| `StatusDot` | 三态状态圆点（`state` 取 `on`/`off`/`unknown`，连通性/健康度指示），语义由 sr-only 文案承载 |
| `Banner` | 区块级常驻提示条（`tone` 取 `info`/`warning`/`danger`），warning/danger 带 `role="alert"`；与瞬时 toast 互补 |
| `Switch` | Radix Switch 薄封装（受控 `checked` + `onCheckedChange`，设置项开关） |
| `useTheme(key?)` / `setTheme` | 主题三态（light/dark/system）读写 `localStorage[key]` + 切 `<html>.dark`；key 默认 `'theme'`，多应用同域时传独立 key |
| `applyStoredTheme(key?)` | 零依赖首屏防白闪函数；从 `@non/ui/theme/preload` 子路径引入，供 index.html 早期脚本调用（不拉 React） |
| `Icon*`（37 个） | 线性描边图标（stroke 1.4 / currentColor，16px 默认） |
| `cn` | 零依赖类名拼接（无 tailwind-merge：同名工具类胜者由样式表顺序决定，消费者只许追加布局类） |
| 日期工具 | `parseDateInput` / `buildMonthMatrix` / `todayInput` / `addDaysInput` / `addMonthsInput` / `addYearsInput` / `startOfWeekInput` / `endOfWeekInput` / `presetRange` / `addToRange` / `toggleDate` / `matchesDate` 等（本地时区纯函数） |

`ConfirmProvider`、`ToastProvider`、`TooltipProvider` 挂在应用根部；`TooltipProvider`
缺失时 Tooltip 直接抛错（Radix 要求）。

### Toast 消息

```tsx
<ToastProvider position="bottom-right" swipeToDismiss>
  <App />
</ToastProvider>
```

`position`（`ToastPosition`）默认 `top-center`，还可选 `top-left`、`top-right`、
`bottom-left`、`bottom-center` 和 `bottom-right`。底部消息向上展开，切换位置保留现有消息和剩余时间。
默认可用鼠标或触屏向左、向右滑动关闭，短拖后松手会回弹，纵向仍可滚动。
设置 `swipeToDismiss={false}` 可禁用横滑，点击关闭和键盘操作仍然可用。

在 `ToastProvider` 内调用 `const toast = useToast()`。`success`、`info`、`warning` 和
`error` 都接受消息文本及可选的 `ToastOptions`。默认显示 3500 毫秒，`duration: Infinity`
保持显示直到手动关闭。点击卡片或关闭按钮可关闭消息，操作按钮执行回调并关闭本条。

```tsx
toast.success('已移除菜单', {
  description: '菜单将在回收站保留 30 天。',
  duration: 8000,
  action: { label: '撤销', onClick: restoreMenu },
})

const result = await toast.promise(publishMenu(), {
  loading: '正在发布…',
  success: '发布成功',
  error: '发布失败',
})
```

`promise` 返回原 Promise，调用方仍需处理拒绝。等待期间消息常驻，完成后原位更新并开始计时。
提前关闭不会取消请求，完成后也不会重新弹出。手写的 `ToastApi` 测试替身需补充 `promise` 方法。

最新消息在前，折叠时首条完整显示、后两层各露出边缘（第 3 层之后收起）。悬停、聚焦卡片或点击堆叠外侧的「展开 N 条消息」按钮可展开全部；展开按钮在顶部位置位于堆叠上方、底部位置位于堆叠下方，展开与收起过程中位置固定不跳动。
展开、控件聚焦或页面隐藏时暂停计时，恢复后按各条剩余时长继续。

### Agent 聊天组合示例

文档站 `#/components/agent-chat`（`docs/src/examples/AgentChatExample.tsx`）演示完整的
「思考 → 工具 → 人工审批 → Markdown → 引用」链路：

- **UI 组件**：`MessageList` / `Message` 负责消息布局与跟随滚动，`Reasoning`、`ToolCall`、
  `ApprovalCard`、`Markdown`、`Sources`、`InlineCitation`、`AgentSteps` 消费纯 props 渲染，`ChatComposer`
  负责输入与停止；`groupChatParts` 将有序 `parts` 折叠为连续思考/工具组。
  正文中的 `[1]`、`[2]` 可直接用 `<Markdown content={text} citations={sources} />` 自动渲染为
  `InlineCitation` 气泡（`n` 映射 `citations[n - 1]`，代码块/行内代码/链接文本内不替换），也可在 JSX 中显式穿插
  `<InlineCitation>`。
- **消费方持有的状态**：`createChatStreamReducer` 维护有序 `parts` 与 `pending`，50ms
  `flushDue` 调度、SSE/WebSocket 传输、定时器、审批回调与消息历史持久化全部在应用层；
  本包不绑死任何流式协议、store 或后端。
- `Sources` 的 `safeHref` 与 `Markdown` 的默认 URL 处理共同约束模型生成链接的协议白名单。

## 文件上传

`FileUpload` 只负责选择、拖拽与校验，不发起任何网络请求；上传传输由调用方通过 `File[]` 自行处理。

```tsx
import { useState } from 'react'
import { FileUpload } from '@non/ui'

export function AttachmentPicker() {
  const [files, setFiles] = useState<File[]>([])
  return (
    <FileUpload
      value={files}
      onChange={setFiles}
      onDrop={(accepted, rejections) => {
        // 由调用方上传到自己的服务
        console.log(accepted, rejections)
      }}
      accept="image/*, .pdf"
      maxSize={5 * 1024 * 1024}
      maxFiles={3}
    />
  )
}
```

`labels`、`getErrorMessage` 与 `validator` 可覆盖默认中文文案与校验规则；`disabled` 同时关闭按钮、选择与拖拽。

每次选择后组件会重置原生 `<input type="file">` 的 `value`（以支持重复选择同一文件），因此不能依赖原生表单自动提交文件；请使用 `onChange` / `onDrop` 持有的 `File[]` 自行构造 `FormData` 上传：

```tsx
const body = new FormData()
files.forEach((file) => body.append('files', file))
await fetch('/api/upload', { method: 'POST', body })
```

## LLM 友好索引（llms.txt）

仓库根的 [llms.txt](llms.txt) 是给 AI 助手的组件索引（reka-ui llms.txt 形态的本地变体）：
每个导出一条「源文件链接 + 一句话 API 摘要」，指向源码 JSDoc 按需精读。本库的 API
文档以源码注释为准。配套 `src/test/llms.test.ts` 双向锁：索引死链、
或 `src/index.ts` 新增导出未登记，`pnpm test` 直接红。包入口 `@non/ui/llms.txt` 已在
exports 暴露，消费方 agent 可直接在 node_modules 内发现。

## 升级

```bash
# 方式一：改 package.json 里的 tag 号后重装
pnpm add @non/ui@github:Nondirectional/non-ui-kit-react#<tag>

# 方式二：tag 范围内升级
pnpm update @non/ui
```

版本约定：git tag 语义化版本（`vX.Y.Z`），包内 `CHANGELOG.md` 记录变更。改包 →
更新 CHANGELOG → 打 tag → 消费方改 tag 升级。本地联调可用 `link:` 指向 checkout；
若用 `file:` 快照，改包后需重装依赖。

## 仓库内开发

```bash
pnpm install
pnpm test        # vitest 全量（组件测试与源码同目录共置）
pnpm typecheck   # tsc --noEmit
```

`template/` 是配套启动模板（copy 出去用的最小应用，非 workspace 子包），见
`template/README.md`。

[组件文档站](docs/README.md) 提供快速开始、交互预览和可复制的组件示例。
