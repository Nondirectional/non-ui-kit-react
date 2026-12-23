# @non/ui

通用 React UI 基础件包：语义设计令牌（浅色、深色与配色预设）+ 薄封装组件套件，抽离自
work-dispatcher 前端沉淀。**源码直出**（ship TS 源码，不做 dist 构建）——所有消费方
均为 Vite，编译发生在下游；Tailwind v4 通过 `@source` 直接扫描包内类名。

- React 19 · TypeScript strict · Tailwind CSS v4（CSS-first，无 tailwind.config.js）
- 组件测试随包迁移（Vitest + Testing Library，`pnpm test` 全量运行）

## 安装

```bash
pnpm add @non/ui@github:Nondirectional/non-ui-kit-react#v0.1.0
```

> `github:Nondirectional/non-ui-kit-react#v0.1.0` 为提交形态的占位写法：包通过 git tag 分发，
> 不发 npm registry。远端仓库建成并打上 `v0.1.0` tag 后即可安装；本地联调可临时用
> `file:../non-ui-kit-react`。依赖 React 19（peerDependencies），消费方需自备
> `react` / `react-dom`。
>
> 注意：pnpm 对 `file:` 目录依赖做的是安装时快照（硬链接副本），且不感知源目录内容
> 变化——改包后消费方需 `rm -rf node_modules && pnpm install` 强制刷新。

## 消费方两处必配（缺一组件即裸奔/无样式）

1. **vite.config.ts** —— 阻止 Vite 预打包包内 TS 源码，并固定其运行时依赖为预打包单实例：

   ```ts
   export default defineConfig({
     // ...
     optimizeDeps: {
       exclude: ['@non/ui'],
       // 与 exclude 成对出现（缺省时若应用直接 import 了其中某个包，会双实例加载，
       // Radix DismissableLayer 层栈协调断裂 → dialog 内弹层不可点）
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
   })
   ```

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

主题防白闪（FOUC）脚本见 `template/index.html`：在 bundle 加载前按
`localStorage['theme']` 给 `<html>` 挂 `.dark` 类。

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

交互式设置可以用 `useTheme` 读取当前生效的明暗，再用 `useThemePalette` 选择对应的配色。

```tsx
import { THEME_PALETTES, ThemeToggle, useTheme, useThemePalette } from '@non/ui'

const modeKey = 'my-app-mode'
const paletteKey = 'my-app-palettes'
const labels = { default: '默认紫', ocean: '海蓝', pine: '松绿', amber: '暖橙' }

export function AppearanceSettings() {
  const { resolvedTheme } = useTheme(modeKey)
  const { palettes, setPalette } = useThemePalette(paletteKey)

  return (
    <>
      <ThemeToggle storageKey={modeKey} />
      <label>
        {resolvedTheme === 'light' ? '浅色配色' : '深色配色'}
        <select
          value={palettes[resolvedTheme]}
          onChange={(event) => {
            const palette = THEME_PALETTES.find((id) => id === event.currentTarget.value)
            if (palette) setPalette(resolvedTheme, palette)
          }}
        >
          {THEME_PALETTES.map((id) => <option key={id} value={id}>{labels[id]}</option>)}
        </select>
      </label>
    </>
  )
}
```

明暗和配色的默认存储键分别为 `theme` 和 `theme-palettes`。用自定义键时，恢复脚本也使用相同的键。
把下面的内联脚本放在 `index.html` 的 `<head>` 中，让浏览器在等待应用 JavaScript 时就应用配色。
在应用样式中用 `body { background: var(--bg); color: var(--fg); }` 让页面底色和文字继承令牌。

```html
<script>
  (() => {
    const root = document.documentElement

    let theme = 'system'
    try {
      const storedTheme = localStorage.getItem('my-app-mode')
      if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
        theme = storedTheme
      }
    } catch {}

    const dark =
      theme === 'dark' ||
      (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    root.classList.toggle('dark', dark)

    let storedPalettes
    try {
      storedPalettes = JSON.parse(localStorage.getItem('my-app-palettes') || 'null')
    } catch {}

    function readPalette(mode) {
      const value =
        storedPalettes && typeof storedPalettes === 'object' && !Array.isArray(storedPalettes)
          ? storedPalettes[mode]
          : undefined
      return value === 'default' || value === 'ocean' || value === 'pine' || value === 'amber'
        ? value
        : 'default'
    }

    root.dataset.paletteLight = readPalette('light')
    root.dataset.paletteDark = readPalette('dark')
  })()
</script>
```

如果应用已有独立的早期启动脚本，也可从 `@non/ui/theme/preload` 调用
`applyStoredTheme(modeKey)` 和 `applyStoredPalettes(paletteKey)`。这两个函数不依赖 React。

## 组件清单

| 导出 | 说明 |
|---|---|
| `Button` | 全部文本按钮：5 variant × 2 size，`loading` 态；icon-only 按钮不走它 |
| `IconButton` | icon-only 按钮：`aria-label` 必填、ghost/active/danger 三变体、sm/md 两尺寸、可选 `tooltip` |
| `NavItem` | 导航行：active 态 `bg-accent-soft text-accent` + `aria-current="page"`、图标槽 |
| `Disclosure` | 原生 details/summary 折叠面板：`summary` + `actions` 槽、plain/card 变体、受控/非受控 |
| `ThemeToggle` | 主题三态切换按钮（浅色→深色→跟随系统循环），`labels` 可覆盖 |
| `SegmentedControl` / `SegmentedControlItem` | 分段单选器（Radix RadioGroup 薄封装，受控 `value`/`onValueChange`，←/→ 漫游即选）：容器 sidebar 内凹底 + 选中 surface 凸起描边药丸；段支持图标+文案 / 纯文案 / 纯图标（纯图标须 `aria-label`）。**切内容用 `Tabs`，选一个取值用本件** |
| `SplitPane` | 可拖拽左右分栏：pointer capture + 键盘调整、ratio 钳制、`role="separator"` |
| `JsonView` | 只读 JSON 查看块：label/tag + 等宽 pre 可滚动、序列化失败降级 |
| `DiffView` | 行级 diff 渲染（红删/绿增），默认最多 300 行；算法见 `diffLines` |
| `Markdown` | Markdown 渲染（GFM + 代码高亮 + `streaming` 光标）；样式需 `@import '@non/ui/markdown.css'` |
| `ChatComposer` | 聊天输入件（受控 textarea + 框内右下角圆形发送/停止按钮，Enter 提交 / Shift+Enter 换行 / IME 不提交；0.8.0 起 2–5 行自适应、框内图标按钮；0.9.0 起框内 accessory 插槽；0.10.0 起 attachments 附件区、onPaste/onDrop 透传、accessoryWidth） |
| `useStickToBottom` / `isNearBottom` | 消息列表跟随滚动 hook（距底 < threshold 跟随，`stick()` 强制贴底） |
| `createChatStreamReducer` | 聊天流式状态机纯 reducer（delta 进 pending，50ms flush 调度由消费方持有） |
| `Input` / `Textarea` | 原生 input / textarea 薄封装（forwardRef，className 只追加布局类） |
| `InlineCode` | 行内代码 chip（soft 底 + 等宽字体 + 紧凑圆角），用于提示文案中的命令/键名 |
| `Select` / `SelectItem` | Radix Select 封装（受控 value、`''`=未选、`width` full/auto、`searchable` 可过滤弹层） |
| `MultiSelect` | Radix DropdownMenu 多选封装（`options` + `value: string[]`、预览截断、`searchable`） |
| `AppDialog` | 统一对话框壳（overlay + 面板 + 标题行 + 关闭钮 + footer 槽位）；`width` 档 `sm`/`md`/`lg`（封顶 384/448/512px）、`xl`（0.7.0 起，≈80vw、上限 1440px，适合宽表 / 多列明细） |
| `DatePicker` / `CalendarPanel` | 自建周一起始月历（Radix Popover 弹层），value `'yyyy-MM-dd'`，`clearable` / `max` |
| `DateTimePicker` | 月历 + 时/分输入行，value `'yyyy-MM-ddTHH:mm'`，缺省时刻 09:00 |
| `Tooltip` / `TooltipProvider` | Radix Tooltip 封装（反色气泡 `bg-fg text-bg`，z-[70]） |
| `ConfirmProvider` / `useConfirm` | 全局确认弹窗，`await confirm({ title, danger? }) → boolean` |
| `ToastProvider` / `useToast` | 轻量 toast（`error`/`success`，3.5s 自动消失，z-[60]） |
| `Dot` | 8px 状态圆点徽标（`inline-block`，带 sr-only 标签） |
| `Card` / `CardHeader` … | 面板容器套件：KPI 卡与面板统一皮肤，`variant="highlight"` accent 左边框强调 |
| `Tabs` / `TabsList` … | Radix Tabs 薄封装（受控 `value`，分段控件形态，图表粒度切换） |
| `Table` / `TableHead` … | 语义表格封装 + 受控表头排序（`sort` + `onSortChange`：同列翻转、新列默认降序） |
| `Badge` | 语义色胶囊徽章（5 变体 soft 底查表，`dot` 前置状态点） |
| `Switch` | Radix Switch 薄封装（受控 `checked` + `onCheckedChange`，设置项开关） |
| `useTheme(key?)` / `setTheme` | 主题三态（light/dark/system）读写 `localStorage[key]` + 切 `<html>.dark`；key 默认 `'theme'`，多应用同域时传独立 key |
| `applyStoredTheme(key?)` | 零依赖首屏防白闪函数；从 `@non/ui/theme/preload` 子路径引入，供 index.html 早期脚本调用（不拉 React） |
| `Icon*`（37 个） | 线性描边图标（stroke 1.4 / currentColor，16px 默认） |
| `cn` | 零依赖类名拼接（无 tailwind-merge：同名工具类胜者由样式表顺序决定，消费者只许追加布局类） |
| 日期工具 | `parseDateInput` / `buildMonthMatrix` / `todayInput` / `addDaysInput` / `presetRange` 等（本地时区纯函数） |

`ConfirmProvider`、`ToastProvider`、`TooltipProvider` 挂在应用根部；`TooltipProvider`
缺失时 Tooltip 直接抛错（Radix 要求）。

## LLM 友好索引（llms.txt）

仓库根的 [llms.txt](llms.txt) 是给 AI 助手的组件索引（reka-ui llms.txt 形态的本地变体）：
每个导出一条「源文件链接 + 一句话 API 摘要」，指向源码 JSDoc 按需精读。本库的 API
文档以源码注释为准。配套 `src/test/llms.test.ts` 双向锁：索引死链、
或 `src/index.ts` 新增导出未登记，`pnpm test` 直接红。包入口 `@non/ui/llms.txt` 已在
exports 暴露，消费方 agent 可直接在 node_modules 内发现。

## 升级

```bash
# 方式一：改 package.json 里的 tag 号后重装
pnpm add @non/ui@github:Nondirectional/non-ui-kit-react#v0.2.1

# 方式二：tag 范围内升级
pnpm update @non/ui
```

版本约定：git tag 语义化版本（`vX.Y.Z`），包内 `CHANGELOG.md` 记录变更。改包 →
更新 CHANGELOG → 打 tag → 消费方改 tag 升级。未发远端前（本地 `file:` 联调），升级
即拉取本地最新代码。

## 仓库内开发

```bash
pnpm install
pnpm test        # vitest 全量（组件测试与源码同目录共置）
pnpm typecheck   # tsc --noEmit
```

`template/` 是配套启动模板（copy 出去用的最小应用，非 workspace 子包），见
`template/README.md`。

[组件文档站](docs/README.md) 提供快速开始、交互预览和可复制的组件示例。
