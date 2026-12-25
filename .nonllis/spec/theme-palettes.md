---
applies-to:
  - 'src/theme/**'
  - 'src/tokens.css'
  - 'src/index.ts'
---

# 主题配色

`useTheme` 解析浅色、深色和跟随系统，实际明暗由 `<html>.dark` 表示。`useThemePalette` 管理 `light`、`dark` 两项配色。根元素上的 `data-palette-light` 和 `data-palette-dark` 使明暗切换与挂到 `body` 的弹层共用同一轮 CSS 计算。样式覆盖 `--bg`、`--surface`、`--accent` 等原始语义变量，`@theme inline` 将这些变量传给工具类。

明暗和配色的默认存储键分别为 `theme` 和 `theme-palettes`。配色存成 `{"light":"ocean","dark":"pine"}` 这类 JSON，缺失或非法的一边回到 `default`。写入时读取另一边最新的存储值，写入失败时保留当前页尚未保存的选择。明暗偏好缺失、非法或不可读时按系统外观解析。`@non/ui/theme/preload` 提供无 React 依赖的 `applyStoredTheme` 与 `applyStoredPalettes`。

自定义数据保存在可选的 `custom.light` 或 `custom.dark` 中，由 `active` 与 `colors` 组成。`light`、`dark` 两个原字段继续记住内置预设。逐组校验色值和对比度，损坏的自定义组回退到该组的内置预设。合并存储以整个模式为单位，包含预设 ID 及其自定义记录。`useThemePalette` 的 `palettes` 返回内置预设，`activePalettes` 返回实际使用项；`lastWrite` 发布最近一次已应用变更的持久化结果。

`resolveCustomPalette` 统一生成预览、保存和预加载使用的语义变量。保留用户指定的主色及两种背景，在经过对比度校验的衍生表面上使用文字令牌，包含悬停背景里的 Markdown 引用链接。根元素只写入两组固定的 `--custom-light-*` 和 `--custom-dark-*` 变量，关闭自定义时清理对应组的覆盖。提示、字段错误和状态文案使用已校验的表面与前景，状态色可作边框或图标。半透明的状态底色会改变实际合成对比度。

首屏脚本用与 Hook 相同的存储键，在读取存储失败时给出与运行时相同的回退。使用 Vite 的 HTML 内联经典脚本做同步恢复。Vite 可能合并 HTML 中的 module 脚本和应用入口，让偏好恢复等到应用脚本下载。验收时阻塞生产构建的应用 JS，在根容器为空时检查明暗类名、配色属性与页面背景的计算样式。

新预设需要浅色和深色两套值。状态色、代码颜色和遮罩由已有明暗令牌定义。使用 `ring-focus` 绘制键盘焦点，柔和强调底色继续用 `accent-soft`。普通和可搜索 Select 以及 MultiSelect 的当前高亮项使用同一份选项样式。变更后检查正文和主操作文字对比度至少 4.5:1，焦点标记相对邻近表面至少 3:1，并检查弹层继承、8 种明暗与配色组合和默认紫的兼容性。

`ThemeSwitcher` 可直接挂在应用布局中（无需额外 Provider），用两个菜单单选组分别设置外观与当前实际明暗配色。色板预览通过局部 `data-theme-preview` / `data-preview-mode` 选择器复用同一份令牌声明，不改变根元素主题属性；自定义预览只在自己的节点覆盖背景、表面及强调色。仅选择后才保存，方向键导航与 Escape 不修改主题。
