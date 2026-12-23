# 主题配色换肤设计

## 语义颜色和 DOM 契约

`<html>.dark` 继续表示实际明暗。组件库在 `tokens.css` 中提供成对的浅色和深色预设。以根元素上的 `data-palette-light`、`data-palette-dark` 记录两边的选择。CSS 在每种明暗下只读取对应属性。例如 `:root:not(.dark)[data-palette-light='ocean']` 使用海蓝浅色，`:root.dark[data-palette-dark='pine']` 使用松绿深色。属性缺失或未知时，由对应明暗的默认值生效。切换明暗只需切换 `.dark`，画面和弹层随同一轮 CSS 计算换肤。

预设覆盖 `--bg`、`--sidebar`、`--surface`、`--surface-hover`、`--border`、`--border-strong`、`--fg`、`--fg-muted`、`--fg-subtle`、`--accent`、`--accent-fg` 和 `--accent-soft`。现有 `@theme inline` 继续把工具类映射到这些变量。`danger`、`success`、`warning`、代码高亮相关变量和遮罩继续由原有明暗定义提供。每个预设校验实际渲染的前景和背景组合，包含主要按钮的现有亮度变化和焦点环。`AppDialog`、`Select` 和其他挂到 `body` 的弹层通过根元素继承主题颜色。

## 公开接口与偏好数据

| 入口 | 接口 | 行为 |
| --- | --- | --- |
| `@non/ui/tokens.css` | `data-palette-light`、`data-palette-dark` | 支持 `default`、`ocean`、`pine`、`amber`，分别对应默认紫、海蓝、松绿、暖橙。消费方也可以直接从 HTML 设置两个属性。 |
| `@non/ui` | `THEME_PALETTES`、`ThemePalette`、`useThemePalette(key?)` | 导出预设 ID、类型和 React Hook。Hook 返回 `palettes` 和 `setPalette(mode, palette)`，其中 `mode` 是实际的 `light` 或 `dark`。同页同一存储键的读取方共享即时状态。 |
| `@non/ui/theme/preload` | `applyStoredPalettes(key?)` | 在 React 加载前读取偏好并应用两个根元素属性。现有的 `applyStoredTheme(key?)` 继续负责 `.dark`。 |

配色默认存储键为 `theme-palettes`，与现有明暗存储键 `theme` 分开。展示站分别使用 `non-ui-docs-palettes` 和既有的 `non-ui-docs-theme`。配色保存为 JSON，例如 `{"light":"ocean","dark":"pine"}`。读取时逐个模式校验预设 ID，缺失、非法值及不可解析的数据回到默认紫。写入只更新所选模式，存储异常时保留本页内存状态。两个属性的所有权与 `.dark` 一样属于当前文档，同一应用应统一使用一个配色存储键。

`ThemeSetting`、`useTheme`、`setTheme`、`ThemeToggle` 和现有存储内容继续按原方式工作。未接入配色的消费方仍从现有样式入口获得默认紫，也无需增加 Provider。

## 展示站接入

- 页头配色入口使用当前的 `useTheme('non-ui-docs-theme')` 解析实际明暗，再从配色 Hook 读取对应选择。界面标出正在编辑浅色或深色，并提供带名称和选中状态的色样。复用可键盘操作的选择组件，并沿用项目现有窄屏弹层行为。
- 在 `docs/index.html` 的早期内联脚本中恢复明暗类名和两个配色属性。脚本与库预加载函数共用解析契约，以相同的正常和异常输入验证结果一致。首屏预加载与 React 挂载分开验证，在应用脚本延迟时直接检查根元素与背景颜色。
- README 和快速开始提供可运行的接入方式，覆盖样式入口、明暗与配色 Hook、首屏恢复、自定义存储键，以及用户如何为两种明暗各选一套配色。

## 验证

- 运行 `pnpm typecheck`、`pnpm test`、`pnpm -C docs typecheck` 和 `pnpm -C docs build`。用单测覆盖默认值、单边损坏、独立写入、同键同步和存储异常。
- 用生产构建测试八种明暗与配色组合、旧明暗偏好、系统实时变化、刷新恢复、首屏计算样式、弹层继承、键盘操作和 320px 页头布局。对新增配色记录正文、主要按钮文本和焦点环的对比度。
- 用独立 Vite 消费端按快速开始接入，验证包公开导出和样式构建，并运行一次存储恢复与切换。
