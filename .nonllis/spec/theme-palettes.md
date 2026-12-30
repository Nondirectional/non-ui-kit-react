---
applies-to:
  - 'src/theme/**'
  - 'src/tokens.css'
  - 'src/index.ts'
  - 'src/components/ui/CustomPaletteDialog*'
  - 'src/components/ui/ThemePaletteSelect*'
---

# 主题配色

`useTheme` 解析浅色、深色和跟随系统，实际明暗由 `<html>.dark` 表示。`useThemePalette` 管理 `light`、`dark` 两项配色。根元素上的 `data-palette-light` 和 `data-palette-dark` 使明暗切换与挂到 `body` 的弹层共用同一轮 CSS 计算。样式覆盖 `--bg`、`--surface`、`--accent` 等原始语义变量，`@theme inline` 将这些变量传给工具类。

明暗和配色的默认存储键分别为 `theme` 和 `theme-palettes`。配色存成 `{"light":"ocean","dark":"pine"}` 这类 JSON，缺失或非法的一边回到 `default`。写入时读取另一边最新的存储值，写入失败时保留当前页尚未保存的选择。明暗偏好缺失、非法或不可读时按系统外观解析。`@non/ui/theme/preload` 提供无 React 依赖的 `applyStoredTheme` 与 `applyStoredPalettes`。

自定义数据保存在可选的 `custom.light` 或 `custom.dark` 中，由 `active` 与 `colors` 组成。`light`、`dark` 两个原字段继续记住内置预设。逐组校验色值和对比度，损坏的自定义组回退到该组的内置预设。合并存储以整个模式为单位，包含预设 ID 及其自定义记录。`useThemePalette` 的 `palettes` 返回内置预设，`activePalettes` 返回实际使用项；`lastWrite` 发布最近一次已应用变更的持久化结果。

`resolveCustomPalette` 统一生成预览、保存和预加载使用的语义变量。保留用户指定的主色及两种背景，在经过对比度校验的衍生表面上使用文字令牌，包含悬停背景里的 Markdown 引用链接。根元素只写入两组固定的 `--custom-light-*` 和 `--custom-dark-*` 变量，关闭自定义时清理对应组的覆盖。提示、字段错误和状态文案使用已校验的表面与前景，状态色可作边框或图标。半透明的状态底色会改变实际合成对比度。

首屏脚本用与 Hook 相同的存储键，在读取存储失败时给出与运行时相同的回退。使用 Vite 的 HTML 内联经典脚本做同步恢复。Vite 可能合并 HTML 中的 module 脚本和应用入口，让偏好恢复等到应用脚本下载。验收时阻塞生产构建的应用 JS，在根容器为空时检查明暗类名、配色属性与页面背景的计算样式。

新预设需要浅色和深色两套值。状态色、代码颜色和遮罩由已有明暗令牌定义。使用 `ring-focus` 绘制键盘焦点，柔和强调底色继续用 `accent-soft`。普通和可搜索 Select 以及 MultiSelect 的当前高亮项使用同一份选项样式。变更后检查正文和主操作文字对比度至少 4.5:1，焦点标记相对邻近表面至少 3:1，并检查弹层继承、8 种明暗与配色组合和默认紫的兼容性。
新增 `shadow-inset` / `shadow-card` / `shadow-raised` / `shadow-float` 四档投影工具类，由 `@theme inline` 的 `--shadow-*` 映射到 `--elevation-*`，分别承担内凹轨道、常规面板、强调对象与弹层，明暗与四套配色共用同一套光源语义。
新增投影只升级组件表面层次类串，既有语义令牌（颜色、圆角、字号）取值一字未改，原值兼容性由 `src/theme/elevation.test.ts` 锁定。

## 公开配色控件契约

- `CustomPaletteDialog` 始终受控（`open` / `onOpenChange` 必传），`initialMode` 默认 `'light'`，`storageKey` 默认 `'theme-palettes'`（内部引用 `DEFAULT_PALETTE_STORAGE_KEY`）。每次 `open` 假 → 真必须重新挂载会话子组件以恢复各模式最后已保存草稿与 `lastValid`（禁止要求消费方用外部 `key` 重置）；关闭后把焦点还给打开前记录的 `document.activeElement`（因 `AppDialog` 无内建 Trigger）。
- `ThemePaletteSelect` 为内置编辑按钮与 `CustomPaletteDialog` 的一体式组合件，`themeStorageKey` 默认 `'theme'`、`paletteStorageKey` 默认 `'theme-palettes'`；`labels.paletteNames` 逐键浅合并，其他 `labels` 键扁平浅合并。预设下拉用 `Select width="auto"`，不用 `className` 覆盖宽度类；提示条以 `absolute` 锚定在组件下方浮出（非 `position: fixed`、不占文档流高度，不撑破固定高度页头；宽度 `w-56 max-w-full` 保证窄屏在视口内），弹层打开时不显示外部提示条，关闭后焦点回到编辑按钮。
- **多实例存储键约束**：`<html>.dark` 与 `<html>` 的 `data-palette-*` / `--custom-*` 是全局单载体；同页面多个 `ThemePaletteSelect` / `CustomPaletteDialog` / `useTheme` / `useThemePalette` 实例必须传相同存储键，同 key 共享模块级 store 自动同步，不同 key 会互相覆盖根属性。文档站示例页与页头共用 `'non-ui-docs-theme'` / `'non-ui-docs-palettes'`。
- 弹层草稿保存规则：只保存当前编辑组；另一组有未保存改动时保持弹层并提示；`persisted=false` 时当前页内存生效并显示存储告警。局部预览仅把 `resolveCustomPalette` 的 tokens 以 inline CSS 变量写到预览 `<section>`，样式引用 `[color:var(...)]` 完整字面量，绝不改写根元素变量。
- 预设色点色值来自 `src/theme/palettes.ts` 的内部常量 `THEME_PALETTE_SWATCH_ACCENTS`（不从根入口导出），以内联 `backgroundColor` 绘制；它与 `tokens.css` 各预设块 `--accent` 由单测经 `vitest.config.ts` 放行 `tokens.css` 后用 `import.meta.glob` `?raw` 原文解析锁定，不得手改漂移。
