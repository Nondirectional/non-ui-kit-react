# 下沉主题配色选择器与自定义配色弹层进包

## Goal
将已在文档站跑通的预设配色选择器 `ThemePaletteSelect`（Q1A：与自定义编辑器一起下沉）与自定义配色编辑弹层 `CustomPaletteDialog` 下沉为 `@non/ui` 公开组件，其中 `ThemePaletteSelect` 采用 **Q2A 一体式形态**（预设/自定义下拉 + 编辑自定义配色入口按钮 + 存储/不可用提示 + 内置编排 `CustomPaletteDialog`）。文档站页头直接改用包内 `ThemePaletteSelect` 并删除 docs 两份旧实现与对应死 CSS，实现单一来源与真实 dogfooding。下沉时解耦 docs 硬编码存储键与 `docs-*` 外部 CSS，遵循语义 token、受控优先与 `DEFAULT_LABELS` 可覆盖规范，并内建「每次打开自动重置草稿会话」以去掉外部 `key` 重挂载 hack。零新增运行时依赖、不新增 CSS 子路径、不改版本号、不 push、不打 tag。

## 调研结论（已核实）
- 原型文件：`docs/src/ThemePaletteSelect.tsx`（186 行）、`docs/src/CustomPaletteDialog.tsx`（333 行），仅被 `docs/src/App.tsx:5,69` 引用；样式依赖 `docs/src/index.css:90` 起的 `.docs-palette-*` / `.docs-custom-*` 规则（含色点 hex、触发器徽标显隐 hack、`position: fixed` 提示框、`SelectItem` 重复 outline、`input[aria-invalid]` 边框色与取色器样式、局部预览布局）。
- **存储键耦合**：原型硬编码 `'non-ui-docs-theme'` 与 `'non-ui-docs-palettes'`。包内标准默认值是 `DEFAULT_THEME_STORAGE_KEY`（`'theme'`，定义于 `src/theme/themeMode.ts`，已从 `src/theme/useTheme.ts` 与根入口导出）与 `DEFAULT_PALETTE_STORAGE_KEY`（`'theme-palettes'`，定义于 `src/theme/palettes.ts`，内部可导入，不从根入口新增导出）。
- **共享 store 同步与根元素单载体**：`useTheme(key)` 与 `useThemePalette(key)` 均为按 `key` 隔离的模块级 store + `useSyncExternalStore`——**同页面多个实例只要传同一个 key 就自动实时同步**。同时 `<html>.dark`（`useTheme` JSDoc 明确说明全局唯一）与 `<html>` 的 `data-palette-*` / `--custom-*`（`useThemePalette` 挂载/换 key 时执行 `syncPaletteRoot(key)`，变更时 `applyStateToRoot`）是全局单载体，因此同页面多实例必须使用相同 key，不能各用各的 key。组件 JSDoc、示例与 README 均需写明这一点。
- **草稿重置缺陷**：原型 `CustomPaletteDialog` 的状态在 `useState` 初始值中，外层靠 `key={dialogSession}` 重挂载才能重置；下沉组件必须内建 `open` 假→真会话重置，使消费方直接受控 `open` 反复开关也不会残留未保存草稿。
- **兄弟组件路径与 API（已核对源码）**：
  - `AppDialog` 来自 `./Dialog`（`src/components/ui/Dialog.tsx`），props 为 `open` / `onOpenChange` / `title` / `children` / `footer?` / `width?: 'sm'|'md'|'lg'|'xl'`（默认 `'md'`，自带 `max-h` 滚动、小屏 bottom sheet 与右上 `aria-label="关闭"` 关闭钮）；不修改 `Dialog.tsx`。
  - `Button` 来自 `./Button`（variant `'primary'|'secondary'|'ghost'|'danger-text'|'danger-solid'`，size `'sm'|'md'`，默认 `'secondary'`/`'md'`）；`IconButton` 来自 `./IconButton`（支持 `ref`、`size`、`variant="ghost"`、`aria-label`、`title`）。
  - `Select` / `SelectItem` 来自 `./Select`：`Select` 支持 `width="auto"`（禁 `className` 用 `w-*` 覆盖宽度）与 `aria-label`、`className`（只追加布局类）；`SelectItem` 支持 `value`、`aria-selected?: boolean`（组件官方注释允许覆盖避免失焦丢选中语义）与 `className`，内建 `SELECT_ITEM_CLASS` 高亮/勾标，无需额外 outline CSS。
  - `FormField` 来自 `./FormField`（`label`、`htmlFor`、`error` 存在时渲染 `text-danger` + `role="alert"` 并替换 `hint`，`className` 只追加布局类）；`Input` 来自 `./Input`（固定 `INPUT_CLASS` 含 `border border-border-strong` 无 ring 类，`className` 无 twMerge，**禁覆盖 `border-*`**，错误态可安全条件追加 `ring-1 ring-danger`）。
  - `SegmentedControl` / `SegmentedControlItem` 来自 `./SegmentedControl`（`value`/`onValueChange`/`aria-label`；选项 `value`）。
  - 图标 `IconSliders`、`IconX` 来自 `../../icons`（`IconProps extends SVGProps<SVGSVGElement>`，支持 `size={16}` 与 `aria-hidden`）；`cn` 来自 `../../cn`。
  - 主题内部模块：`useTheme`、`DEFAULT_THEME_STORAGE_KEY` 来自 `../../theme/useTheme`；`useThemePalette` 来自 `../../theme/useThemePalette`；`THEME_PALETTES`、`DEFAULT_PALETTE_STORAGE_KEY`、`THEME_PALETTE_SWATCH_ACCENTS`（本任务新增）与类型 `ThemePalette`、`ThemeActivePalette`、`ThemePaletteMode` 来自 `../../theme/palettes`；`DEFAULT_CUSTOM_PALETTES`、`resolveCustomPalette` 与类型 `CustomPaletteColors` 来自 `../../theme/customPalette`。
  - 预览变量已核实存在：`resolveCustomPalette` 产出的 `tokens` 键属于 `OWNED_CUSTOM_TOKEN_NAMES`（含 `--bg`、`--surface`、`--fg`、`--fg-muted`、`--accent`、`--accent-fg`、`--accent-soft`、`--focus` 等，见 `src/theme/palettes.ts:57-71`），`--accent-fg` 由算法保证与 `--accent` 对比度达标。

## Requirements

### 一、`CustomPaletteDialog`（`src/components/ui/CustomPaletteDialog.tsx` + 同目录测试）

- **Props 与类型契约**（组件值与两个类型从根入口导出）：
  ```ts
  import type { ThemePaletteMode } from '../../theme/customPalette'

  export interface CustomPaletteDialogLabels {
    title: string                                  // '编辑自定义配色'
    description: string                            // '保存仅启用当前模式的自定义配色，另一组草稿会保留。'
    lightMode: string                              // '浅色'
    darkMode: string                               // '深色'
    modeGroupAriaLabel: string                     // '编辑明暗模式'
    reset: string                                  // '恢复默认色'
    cancel: string                                 // '取消'
    save: (modeLabel: string) => string             // (m) => `保存${m}`
    accentField: string                            // '主色'
    backgroundField: string                        // '页面背景'
    surfaceField: string                           // '卡片背景'
    colorPickerAria: (fieldLabel: string) => string // (l) => `${l}取色器`
    invalidNotice: string                          // '当前草稿未通过校验，预览保留上次有效配色，修正后才能保存。'
    issuesTitle: string                            // '配色组合需要调整：'
    storageWarning: string                         // '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。'
    saveError: string                              // '保存失败，请检查当前配色后重试。'
    savedKeepOpen: (modeLabel: string) => string    // (m) => `已保存${m}自定义配色，另一组草稿尚未保存。`
    previewAriaLabel: string                       // '配色预览'
    previewTitle: string                           // '实时预览'
    lastValidPreviewTitle: string                  // '上次有效预览'
    previewCardTitle: string                       // '卡片标题'
    previewCardText: string                        // '正文与次要文字在页面和卡片上保持清晰可读。'
    previewPrimaryAction: string                   // '主要操作'
    previewFocusLabel: string                      // '焦点标记'
  }

  export interface CustomPaletteDialogProps {
    /** 受控打开态（必传，组件始终受控） */
    open: boolean
    /** 打开态变化回调（取消按钮、Esc、遮罩、右上角关闭及保存完成时触发） */
    onOpenChange: (open: boolean) => void
    /** 每次打开新会话时默认选中的编辑明暗组，默认 'light' */
    initialMode?: ThemePaletteMode
    /** 配色存储键，默认 'theme-palettes'（内部引用 DEFAULT_PALETTE_STORAGE_KEY） */
    storageKey?: string
    /** 覆盖默认简体中文文案（扁平 Partial，{ ...DEFAULT_LABELS, ...labels } 浅合并） */
    labels?: Partial<CustomPaletteDialogLabels>
    /** 只追加对话框正文内容容器的布局类 */
    className?: string
  }
  ```
  `DEFAULT_LABELS` 为模块内常量（不从根入口导出）；文案合并与 `Sources.tsx` 一致用 `{ ...DEFAULT_LABELS, ...labels }`。
- **内建会话重置（替代外部 `key` hack）**：
  - 外层 `CustomPaletteDialog` 在 `if (!open) return null` 之前无条件调用 `useThemePalette(storageKey)` 取得 `customPalettes` / `saveCustomPalette` 并作为 props 传给会话子组件（hook 在关闭时仍常驻订阅 store 并在挂载时 `syncPaletteRoot` 同步 `<html>`；会话子组件内不再重复调用 hook）。
  - 外层维护 `session` 状态与 `prevOpen` 状态：用 React 官方「渲染期根据上一次 props 派生调整 state」模式（`const [lastOpen, setLastOpen] = useState(open); const [session, setSession] = useState(() => (open ? 1 : 0)); if (open !== lastOpen) { setLastOpen(open); if (open) setSession((s) => s + 1) }`）或等价的无闪烁实现，保证 `open` 首次挂载为 `true` 时 `session=1`，之后每次 `open` 假→真时 `session` 递增且不会多渲染脏草稿。
  - 会话内容抽到文件内私有子组件 `<CustomPaletteEditorSession key={session} ... />`（仅 `open === true` 时渲染，关闭时可卸载或保留挂载但不影响下次 `session` 变化重挂载——**推荐 `{open ? <CustomPaletteEditorSession key={session} ... /> : null}` 直接只在打开时挂载，更简单彻底**：每次打开都是全新挂载的子组件，`drafts`/`lastValid`/`editingMode`/`storageWarning`/`saveStatus`/`saveError` 全部在子组件 `useState` 初始值中干净初始化，天然实现丢弃未保存草稿！外层只保留 `AppDialog` 的 `open` 由 Radix 控制过渡——若 `open` 变 false 立即卸载 children，`AppDialog` 内部 `Dialog.Root` 仍然收到 `open=false` 正常关闭并触发焦点归还，无视觉残留）。
    - 子组件 `drafts` 初值：`light` 取 `copyColors(customPalettes.light ?? DEFAULT_CUSTOM_PALETTES.light)`，`dark` 同理；`lastValid` 初值用 `createPreview` 生成；`editingMode` 初值 `initialMode`；警告/状态/错误初值均为 `null`。
    - 采用这种「`open` 为假时不渲染会话子组件、`open` 为真时渲染新挂载会话子组件」结构即可**无需 `session` 计数**，逻辑最简且绝无残留草稿。会话子组件内 `useState` 引用 `customPalettes` 快照（仅在打开会话期间消费方外部若同时保存同 key 配色导致 `customPalettes` 更新，`drafts` 保持用户当前草稿不被覆盖，符合「草稿归用户本次编辑所有」直觉）。
- **编辑、校验、预览与保存行为**：
  - 编辑组切换：`SegmentedControl`（`aria-label={labels.modeGroupAriaLabel}`，`value={editingMode}`，`onValueChange={handleModeChange}`）含 `light`/`dark` 两项（文案 `labels.lightMode`/`labels.darkMode`）。切组只改变编辑器 `editingMode` 与局部预览，**不改变站点当前明暗**。
  - 顶行说明文案 `labels.description`（`text-xs leading-5 text-fg-muted`）；「恢复默认色」`Button`（`type="button"`，`variant="ghost"`，`size="sm"`，文案 `labels.reset`）仅重置当前编辑组草稿为 `DEFAULT_CUSTOM_PALETTES[editingMode]` 副本。
  - 字段数组固定 `FIELDS = ['accent', 'background', 'surface'] as const`：每字段标签分别取 `labels.accentField` / `labels.backgroundField` / `labels.surfaceField`（集中映射 `fieldLabels: Record<PaletteField, string>`，让 `withFieldContext` 同步使用当前 `labels` 标签）。`FormField` 的 `htmlFor` 用 `${idBase}-${editingMode}-${field}`（`useId().replace(/:/g, '')` 生成 `idBase`），`error` 为该字段单字段 issues 拼接文案。
  - 每个字段行 `<div className="flex items-stretch gap-2">`：
    - `<input type="color" aria-label={labels.colorPickerAria(fieldLabel)} value={toPickerColor(currentDraft[field], lastValid[editingMode].colors[field])} onChange={...}>` 类名：`h-10 w-11 shrink-0 cursor-pointer rounded-md border border-border-strong bg-surface p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0 [&::-moz-color-swatch]:rounded-sm [&::-moz-color-swatch]:border-0`。
    - `<Input id={inputId} value={currentDraft[field]} onChange={...} placeholder="#863BFF" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={fieldError ? true : undefined} className={cn('min-w-0 flex-1 font-mono', fieldError && 'ring-1 ring-danger')} />`（`placeholder` 是格式提示非颜色类，沿用 docs 的 `#863BFF` 或统一小写均可；测试不要依赖 placeholder 颜色）。
  - `resolution = resolveCustomPalette(editingMode, currentDraft)`：
    - `resolution.ok` 时 `currentPreview` 用 `resolution.tokens`（浅拷贝）与 `resolution.colors`，并在草稿更新 `updateDraft` 时同步刷新 `lastValid[editingMode]`（`tokens` 浅拷贝 + `copyColors(resolved.colors)`）；`!resolution.ok` 时 `currentPreview` 用 `lastValid[editingMode]`。
    - `fieldErrors` 只收 `issue.fields.length === 1` 的 `message`（经 `withFieldContext` 包装）；`issue.fields.length !== 1` 的进 `relationshipIssues`（保持 `{ fields, message }` 结构）。
    - `withFieldContext(fields, message)`：若 `message` 已包含任一相关字段标签则不重复加前缀，否则用 `${fields.map(f => fieldLabels[f]).join('、')}：${message}`（空 fields 直接返回 `message`）。
  - 非法草稿提示区（`!resolution.ok` 时渲染）：`labels.invalidNotice` 放在 `role="status"` 的提示块（`rounded-md border border-border bg-surface-hover px-2.5 py-2 text-xs leading-5 text-fg`），`relationshipIssues.length > 0` 时另渲染 `role="alert"` 块（`rounded-md border border-border bg-surface px-2.5 py-2 text-xs leading-5 text-fg` + 标题 `labels.issuesTitle` + `<ul className="mt-1 list-disc space-y-0.5 pl-4">` 列表）。保存按钮 `disabled={!resolution.ok}`。
  - 预览区：`<section aria-label={labels.previewAriaLabel} style={previewStyle} className="rounded-md border-[color:var(--border)] bg-[color:var(--bg)] p-3 text-[color:var(--fg)]">`，其中 `previewStyle = { ...currentPreview.tokens, colorScheme: editingMode } as CSSProperties`。内部子元素使用完整字面量 `[color:var(...)]`：
    - 顶部行 `mb-2 flex items-center justify-between gap-2 text-xs text-[color:var(--fg-muted)]`：左侧文本 `{resolution.ok ? labels.previewTitle : labels.lastValidPreviewTitle}`，右侧模式胶囊 `rounded-full border border-[color:var(--border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[color:var(--fg)]`（显示 `labels.lightMode`/`labels.darkMode`）。
    - 卡片 `grid gap-1.5 rounded-sm border border-[color:var(--border)] bg-[color:var(--surface)] p-3 text-[color:var(--fg)]`：卡片标题（`text-sm font-semibold text-[color:var(--fg)]`，文案 `labels.previewCardTitle`）、正文（`text-xs leading-5 text-[color:var(--fg-muted)]`，文案 `labels.previewCardText`）、动作行（`mt-1 flex flex-wrap items-center gap-3 text-xs`：主操作示意 `<span className="rounded-md bg-[color:var(--accent)] px-2.5 py-1 text-[color:var(--accent-fg)]">{labels.previewPrimaryAction}</span>` + 焦点示意 `<span className="rounded-sm px-1 py-0.5 text-[color:var(--fg)] ring-2 ring-[color:var(--focus)]">{labels.previewFocusLabel}</span>`）。
  - 底部提示：`storageWarning ?? saveStatus` 非空时渲染 `<p role="status" className="rounded-md border border-border bg-surface-hover px-2.5 py-2 text-xs leading-5 text-fg">{...}</p>`；`saveError` 非空时渲染 `<p role="alert" className="rounded-md border border-border bg-surface px-2.5 py-2 text-xs leading-5 text-danger">{labels.saveError...}</p>`（`role="alert"` 已满足播报，不与其他 `role="alert"` 混淆测试用文本匹配）。
  - `AppDialog` 参数：`open={open}`、`onOpenChange={onOpenChange}`、`title={labels.title}`、`width="md"`，`footer` 为「取消」`Button`（`type="button"`，`onClick={() => onOpenChange(false)}`）与「保存当前模式」`Button`（`type="button"`，`variant="primary"`，`disabled={!resolution.ok}`，`onClick={handleSave}`，文案 `labels.save(modeLabel)`，其中 `modeLabel = editingMode === 'light' ? labels.lightMode : labels.darkMode`）。
  - `handleSave` 逻辑（与原型语义一致）：
    - `if (!resolution.ok) return`；
    - `result = saveCustomPalette(editingMode, currentDraft)`；`!result.ok` → `setSaveError(labels.saveError)` 返回。
    - 成功时计算 `otherMode` 与 `keepOpen = hasUnsavedChanges(otherMode)`（`hasUnsavedChanges` 比较 `resolveCustomPalette` 成功后的规范化 `colors` 与 `customPalettes[mode] ?? DEFAULT_CUSTOM_PALETTES[mode]` 解析后的 `colors` 是否不同，任一解析失败视为有改动，与原型一致）：
      - `result.persisted`：`setStorageWarning(null)`；`setSaveStatus(keepOpen ? labels.savedKeepOpen(modeLabel) : null)`；若 `!keepOpen` 调 `onOpenChange(false)`。
      - `!result.persisted`：`setStorageWarning(labels.storageWarning)`；`setSaveStatus(null)`（保持弹层打开）。
  - `handleFieldChange` / `updateDraft` 时清空 `saveStatus` 与 `saveError`（与原型一致，修改草稿即清除上一次保存反馈）。
  - JSDoc 写明：受控 `open`；每次 `false→true` 重新挂载会话、丢弃未保存草稿；保存的是当前编辑组，另一组草稿不会一并提交；`storageKey` 默认 `'theme-palettes'`，同页面多个实例应共享同一个 `paletteStorageKey` 以保持 `<html>` 根配色同步；支持 `labels` 浅合并。

### 二、`ThemePaletteSelect`（Q2A 一体式：`src/components/ui/ThemePaletteSelect.tsx` + 同目录测试）

- **色点常量（放 `src/theme/palettes.ts`）**：
  - 在 `src/theme/palettes.ts` 导出 `export const THEME_PALETTE_SWATCH_ACCENTS: Readonly<Record<ThemePalette, Readonly<Record<'light' | 'dark', string>>>>`，值为四套预设浅/深色在 `src/tokens.css` 中的 `--accent` 数据值（`default` 取基础 `:root` / `:root.dark` 的 `--accent`；`ocean`/`pine`/`amber` 取各 `[data-palette-*]` 块中的 `--accent`），附 JSDoc 说明「与 tokens.css 预设主色一致，供选择器色点内联展示，由单测从 tokens.css 原文解析锁定」。
  - **不从 `src/index.ts` barrel 导出 `THEME_PALETTE_SWATCH_ACCENTS`**（内部数据常量，不扩大公开 API 面）。
- **Props 与类型契约**（组件值与两个类型从根入口导出；同时把已有类型 `ThemeActivePalette` 从 `./theme/palettes` 以 `export type` 补进根入口，方便消费方标注 `paletteNames` 键类型）：
  ```ts
  import type { ThemeActivePalette, ThemePaletteMode } from '../../theme/palettes'

  export interface ThemePaletteSelectLabels {
    /** 预设/自定义显示名（嵌套 Partial 字典，按 {...DEFAULT_PALETTE_NAMES, ...labels?.paletteNames} 逐键合并） */
    paletteNames: Partial<Record<ThemeActivePalette, string>>
    /** 当前浅色组徽标/模式文案（默认 '浅色'） */
    lightMode: string
    /** 当前深色组徽标/模式文案（默认 '深色'） */
    darkMode: string
    /** 编辑入口按钮 aria-label 与 title（默认 '编辑自定义配色'） */
    editAriaLabel: string
    /** 未保存可用自定义配色时提示（默认 '当前模式还没有保存可用的自定义配色。'） */
    unavailableCustom: string
    /** localStorage 写入失败但内存已生效提示（默认 '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。'） */
    storageWarning: string
    /** 关闭提示按钮 aria-label（默认 '关闭配色提示'） */
    noticeCloseAriaLabel: string
    /** 下拉可访问名称（默认 (modeLabel, paletteLabel) => `配色：${modeLabel} · ${paletteLabel}`） */
    selectAriaLabel: (modeLabel: string, paletteLabel: string) => string
  }

  export interface ThemePaletteSelectProps {
    /** 明暗模式存储键，默认 'theme'（内部引用 DEFAULT_THEME_STORAGE_KEY） */
    themeStorageKey?: string
    /** 配色存储键，默认 'theme-palettes'（内部引用 DEFAULT_PALETTE_STORAGE_KEY） */
    paletteStorageKey?: string
    /** 覆盖默认文案；paletteNames 逐键浅合并 */
    labels?: Partial<ThemePaletteSelectLabels>
    /** 只追加外层容器布局类 */
    className?: string
  }
  ```
- **结构与行为**：
  - 内部 `const modeKey = themeStorageKey ?? DEFAULT_THEME_STORAGE_KEY`、`const paletteKey = paletteStorageKey ?? DEFAULT_PALETTE_STORAGE_KEY`；`const { resolvedTheme } = useTheme(modeKey)`（`resolvedTheme` 类型为 `'light' | 'dark'`）。
  - `const { activePalettes, customPalettes, lastWrite, setPalette, activateCustomPalette } = useThemePalette(paletteKey)`；`activePalette = activePalettes[resolvedTheme]`（类型 `ThemeActivePalette`），`customColors = customPalettes[resolvedTheme]`，`modeLabel = resolvedTheme === 'light' ? labels.lightMode : labels.darkMode`，`paletteNames = { ...DEFAULT_PALETTE_NAMES, ...labels?.paletteNames }`（`DEFAULT_PALETTE_NAMES` 覆盖全部 5 个 `ThemeActivePalette` 键，合并后类型按 `Record<ThemeActivePalette, string>` 处理），`paletteLabel = paletteNames[activePalette]`。
  - 外层 `<div className={cn('flex min-w-0 flex-wrap items-center gap-1.5', className)}>`（或 `inline-flex`/`flex`，保持页头紧凑布局，与原页头 `.docs-palette-controls` 的 flex 紧凑布局对齐用 `flex min-w-0 items-center gap-1`）：
    - `<Select value={activePalette} onValueChange={handleValueChange} width="auto" aria-label={labels.selectAriaLabel(modeLabel, paletteLabel)} className="max-w-36 min-w-0">`（`Select` 内建 `TRIGGER_CLASS` 已含 `gap-2 px-3 py-2 text-sm`，不要追加与其冲突的 `px-*`/`py-*`/`text-*` 类；`max-w-36` 与 `min-w-0` 不与内建 `w-auto` 冲突——若 `TRIGGER_CLASS`/`WIDTH_CLASS` 无 `max-w-*` 则安全，已核实 `WIDTH_CLASS` 只有 `w-full`/`w-auto`）。
    - 选项节点私有组件/函数 `renderOption(palette: ThemeActivePalette, swatchColor: string)`：`<span className="inline-flex min-w-0 items-center gap-1.5"><span aria-hidden="true" className="size-3 shrink-0 rounded-full border border-border-strong" style={{ backgroundColor: swatchColor }} /><span className="min-w-0 truncate">{paletteNames[palette]}</span><span className="shrink-0 rounded-full border border-border bg-surface-hover px-1 py-0.5 text-[11px] leading-none text-fg">{modeLabel}</span></span>`（触发器与选项列表统一显示色点+名称+当前组模式徽标）。
      - 内置色点色值：`<SelectItem key={p} value={p} aria-selected={p === activePalette}>{renderOption(p, THEME_PALETTE_SWATCH_ACCENTS[p][resolvedTheme])}</SelectItem>`。
      - `customColors` 非空时追加 `<SelectItem value="custom" aria-selected={activePalette === 'custom'}>{renderOption('custom', customColors.accent)}</SelectItem>`；`customColors` 为空时不渲染 `custom` 项。
    - 相邻 `<IconButton ref={editorTriggerRef} aria-label={labels.editAriaLabel} title={labels.editAriaLabel} variant="ghost" onClick={openEditor}><IconSliders size={16} aria-hidden /></IconButton>`（已核实 `IconButton` 内建默认 `type="button"` 防表单误提交，支持 `forwardRef` 与 `title` 透传）。
  - `handleValueChange(value: string)`：
    - `value === 'custom'`：`result = activateCustomPalette(resolvedTheme)`；若 `!result.ok` 则 `setNotice(labels.unavailableCustom)`，成功则依赖 `lastWrite` effect 更新提示。
    - 否则 `THEME_PALETTES.find((p) => p === value)` 命中时 `setPalette(resolvedTheme, palette)`；未命中忽略。
  - `notice` 状态与 `lastWrite` effect：`useEffect(() => { if (!lastWrite) return; setNotice(lastWrite.persisted ? null : labels.storageWarning) }, [lastWrite, labels.storageWarning])`（写入成功清除提示；若 `notice` 是手动设置的 `unavailableCustom` 而随后外部保存成功，也会被新 `lastWrite.persisted=true` 清掉，合理）。
  - 提示条渲染：`!dialogOpen && notice` 时在 `relative` 根容器内渲染锚定下方浮出的提示卡片 `<div role="status" aria-live="polite" className="absolute right-0 top-full z-50 mt-2 flex w-56 max-w-full items-start gap-2 rounded-md border border-border-strong bg-surface px-3 py-2 text-xs leading-5 text-fg shadow-md"><span className="min-w-0 flex-1">{notice}</span><IconButton aria-label={labels.noticeCloseAriaLabel} size="sm" variant="ghost" onClick={() => setNotice(null)}><IconX size={14} aria-hidden /></IconButton></div>`（不遮挡相邻固定偏移布局；临时浮出提示可点关闭按钮或随下一次成功写入自动消除）。外层根容器为 `relative flex min-w-0 flex-col gap-2`（提示卡片因 `absolute` 不占文档流，根容器高度恒等于第一行控件行高，嵌入 `h-15` 固定高度页头也不撑破或溢出页头；`right-0` 对齐控件右缘，`w-56` 224px 配 `max-w-full`（相对外层容器宽度封顶，保证提示条左右边界不超出组件容器范围，任意窄容器/页面位置下均不溢出视口；示例传 `className="w-full max-w-sm"` 使容器撑满卡片内容宽度），实测页头与示例提示条左右均在视口内）。
  - 编辑弹层状态：`dialogOpen`、`dialogMode`（初值 `resolvedTheme`）、`editorTriggerRef`、`hasOpenedDialogRef`（原型的 ref 焦点归还模式）：
    - `openEditor()`：`setDialogMode(resolvedTheme)`；`setDialogOpen(true)`。**不传 `key`**，直接渲染 `<CustomPaletteDialog open={dialogOpen} initialMode={dialogMode} storageKey={paletteKey} onOpenChange={setDialogOpen} />`（始终挂载受控，依赖其内建 `open` 假→真会话重置）。
    - `useEffect` 焦点归还：沿用原型 `dialogOpen` 为真时置 `hasOpenedDialogRef.current = true`；当 `dialogOpen` 变假且 `hasOpenedDialogRef.current` 为真时置假并 `requestAnimationFrame(() => editorTriggerRef.current?.focus())` 返回清理取消 rAF。注意与 `AppDialog` Radix 自带 `onCloseAutoFocus` 的先后顺序：rAF 在 Radix 同步 closeAutoFocus 之后执行，因此最终焦点稳定在编辑按钮上（用浏览器实测验证）。

### 三、文档站迁移与死代码清理（Q1A + Q2A 确定执行）

- `docs/src/App.tsx`：把 `import { ThemePaletteSelect } from './ThemePaletteSelect'` 改为从 `@non/ui` 导入 `ThemePaletteSelect`（并入现有 `@non/ui` import 语句），页头第 69 行改为 `<ThemePaletteSelect themeStorageKey="non-ui-docs-theme" paletteStorageKey="non-ui-docs-palettes" />`。核对 `App.tsx` 上下文与相邻组件间距（原 `ThemePaletteSelect` 自身有 `flex gap-1` 容器，新组件外层同样为紧凑 flex 容器，保持页头视觉协调）。
- 删除 `docs/src/ThemePaletteSelect.tsx` 与 `docs/src/CustomPaletteDialog.tsx`。
- 清理 `docs/src/index.css`：删除不再有任何引用的 `.docs-palette-controls`、`.docs-palette-trigger`、`.docs-palette-option`、`.docs-palette-name`、`.docs-palette-mode`、`.docs-palette-swatch`、`.docs-palette-item`、`.docs-palette-notice`、`.docs-custom-field`、`.docs-custom-color-picker`、`.docs-custom-invalid-note`、`.docs-custom-notice`、`.docs-custom-issues`、`.docs-custom-preview*` 相关全部 CSS 规则块（删除后全仓 `grep -rn "docs-palette\|docs-custom" docs/` 必须零命中）。
- 其他文档站样式（如页头主题切换 `ThemeToggle`、`docs` 布局）保持不变；确认页头在窄屏与宽屏下不与相邻 `ThemeToggle` 重叠。

### 四、五件套、示例页与规范同步

1. `src/index.ts`：
   - 主题分组增加 `export { CustomPaletteDialog } from './components/ui/CustomPaletteDialog'` 与 `export type { CustomPaletteDialogLabels, CustomPaletteDialogProps } from './components/ui/CustomPaletteDialog'`；
   - 增加 `export { ThemePaletteSelect } from './components/ui/ThemePaletteSelect'` 与 `export type { ThemePaletteSelectLabels, ThemePaletteSelectProps } from './components/ui/ThemePaletteSelect'`；
   - 在已有 `export type { ThemePalette } from './theme/palettes'` 处补 `ThemeActivePalette`（`export type { ThemeActivePalette, ThemePalette } from './theme/palettes'`）。不导出 `THEME_PALETTE_SWATCH_ACCENTS`、`DEFAULT_PALETTE_STORAGE_KEY` 或内部 `DEFAULT_LABELS`。
2. `llms.txt`：在 `## 主题` 分组（`[useThemePalette]` / `[THEME_PALETTES / ThemePalette]` 附近）新增两条 `[CustomPaletteDialog](src/components/ui/CustomPaletteDialog.tsx): ...` 与 `[ThemePaletteSelect](src/components/ui/ThemePaletteSelect.tsx): ...` 条目，格式与现有条目一致，说明 props、默认值（`initialMode` 默认 `'light'`，`storageKey`/`paletteStorageKey` 默认 `'theme-palettes'`，`themeStorageKey` 默认 `'theme'`）、`open` 假→真自动重置草稿会话、共享同存储键根同步约束、`labels` 覆盖方式与导出类型名；`[THEME_PALETTES / ThemePalette]` 条目说明同步提及新增类型导出 `ThemeActivePalette`（`ThemeActivePalette = ThemePalette | 'custom'`）。`src/test/llms.test.ts` 反向锁通过。
3. `README.md`：
   - 「组件清单」表格在 `ThemeToggle` 附近新增 `ThemePaletteSelect` 与 `CustomPaletteDialog` 两行，描述与真实 props/默认值准确一致。
   - 「主题配色」小节在现有手写 hook `<select>` 示例之前插入「直接用内置控件（推荐）」小段（约 15 行 TSX 代码块）：演示 `<ThemeToggle storageKey={modeKey} />` 与 `<ThemePaletteSelect themeStorageKey={modeKey} paletteStorageKey={paletteKey} />`（一体式，一行接入含自定义编辑），并附 `CustomPaletteDialog` 独立受控用法简述（如放在设置页弹窗：`open`/`onOpenChange`/`initialMode`/`storageKey={paletteKey}`）。说明默认键 `'theme'`/`'theme-palettes'`，强调「同页面多处使用时请传同一个存储键——`<html>.dark` 与 `data-palette-*` 是全局单载体，相同 key 的不同实例会通过内部 store 自动同步，不同 key 会互相覆盖根属性」。保留原 hook 示例供自定义布局参考。
4. `CHANGELOG.md`：`## Unreleased` 顶部追加非破坏新增条目（`ThemePaletteSelect`、`CustomPaletteDialog` 组件与导出类型 `ThemePaletteSelectProps`/`ThemePaletteSelectLabels`/`CustomPaletteDialogProps`/`CustomPaletteDialogLabels`/`ThemeActivePalette` 类型导出，以及文档站页头切换为包内组件），不改 `package.json` 版本号、不 push、不打 tag。
5. 文档站示例页（均放进 `docs/src/components.ts` `'导航与布局'` 分组 `theme-toggle` 后面，使用 `page(slug, title, description)` 标准注册）：
   - `docs/src/examples/CustomPaletteDialogExample.tsx` → `page('custom-palette-dialog', 'CustomPaletteDialog', ...)`（默认导出，文件内无需引额外 CSS，只引 `import { Button, CustomPaletteDialog, useTheme, useThemePalette } from '@non/ui'`）。
     - **固定使用与站点页头相同的存储键**：`useTheme('non-ui-docs-theme')`、`useThemePalette('non-ui-docs-palettes')` 用于展示当前已保存自定义色值与最近写入状态，`<CustomPaletteDialog open={open} onOpenChange={setOpen} initialMode={dialogMode} storageKey="non-ui-docs-palettes" />`（**不传 `key` 属性**，直观验证内建重置）。
     - 两个打开按钮：「编辑浅色自定义配色」（`setDialogMode('light'); setOpen(true)`）与「编辑深色自定义配色」（`setDialogMode('dark'); setOpen(true)`）；展示当前 `customPalettes.light` / `customPalettes.dark` 是否已保存（有则用色块+hex 文本展示，色块色值用 inline `style.backgroundColor` 读自 hook 数据而非 hex 字面量类）；示例显著位置写明「本示例与页头共享配色存储（`non-ui-docs-palettes`），保存自定义配色会实时应用到整个文档站；点取消或关闭不会写入」。
   - `docs/src/examples/ThemePaletteSelectExample.tsx` → `page('theme-palette-select', 'ThemePaletteSelect', ...)`。
     - 渲染 `<ThemePaletteSelect themeStorageKey="non-ui-docs-theme" paletteStorageKey="non-ui-docs-palettes" />`（与页头同 key，两个实例共享模块 store 自动同步；根属性幂等一致）。
     - 旁边/下方提供一个「还原为默认配色（默认紫）」按钮（用 `useThemePalette('non-ui-docs-palettes').setPalette` 对 `resolvedTheme` 或两组 `light`/`dark` 同时 `setPalette` 回 `'default'` 预设——为让验收后整站完全还原，按钮同时把 `light` 与 `dark` 预设重置为 `'default'` 并提示已还原），方便用户和自动化验收后一键还原站点外观。
     - 说明文案明确告知「此处与页头共享存储，切换预设或保存自定义配色会实时改变整站（含页头）外观；点击『还原为默认配色』可恢复默认紫预设」。
     - 若 Q1A+Q2A 下 `ThemePaletteSelect` 根提示条在页头与示例同时打开弹层时互不干扰（各自独立 `dialogOpen` 与 `notice` state，但共享 `lastWrite` store——注意：`lastWrite` 是共享 store 字段！在示例页修改配色导致 `lastWrite` 更新为 `{ persisted: true }` 时，页头 `lastWrite` effect 会清掉页头旧提示，正常；若 `persisted=false` 两个实例都会显示存储告警，语义正确）。单测与浏览器覆盖两个实例同 key 状态同步。
6. 规范同步（**只改主题域规范，不改 `agent-ui.md`**）：
   - `.nonllis/spec/theme-palettes.md` frontmatter `applies-to` 增加 `'src/components/ui/CustomPaletteDialog*'` 与 `'src/components/ui/ThemePaletteSelect*'`；正文追加「公开配色控件契约」小节，写明：props 与默认存储键（`theme`/`theme-palettes`）、`labels` 扁平/嵌套字典合并规则、`CustomPaletteDialog` 受控 `open` 且每次 `open` 假→真重新初始化草稿（禁止要求消费方传 `key` 重置）、保存保持/关闭与 `persisted=false` 行为、局部预览 CSS 变量只作用于预览容器、多实例必须共享同存储键以同步 `<html>` 单载体、`THEME_PALETTE_SWATCH_ACCENTS` 与 `tokens.css` 预设 `--accent` 由单测锁定、提示条 `absolute` 锚定浮出、非 fixed 且不占文档流高度。
   - `.nonllis/spec/index.md` Pre-Development Checklist 中 `src/theme/**`、`src/tokens.css`、`src/index.ts` 指向 `theme-palettes.md` 的那一行路径列表追加 `src/components/ui/CustomPaletteDialog*`、`src/components/ui/ThemePaletteSelect*`。
   - 核对 `.nonllis/spec/component-docs.md` `## 明暗与配色` 段落：页头读取 `lastWrite` 显示预设和自定义共用持久化状态、自定义编辑器预览/保存/草稿规则在新包内组件下仍全部成立，无需改文字则不动；若有与「docs 本地文件实现」绑定的过时表述（如无具体文件名绑定则保持）按需做最小准确性更新（若需改 `component-docs.md`，其路径已在 `docs/**` 规范范围内，并补进 Planned Paths/提交清单——只有确有必要才改，优先不动）。

### 排除项（Non-goals）
- 不改 `src/theme/palettes.ts` 的存储结构、合并/校验/对比度算法、`useTheme`、`useThemePalette`、`resolveCustomPalette`、`customPalette.ts`、`applyStoredPalettes` 等行为（仅在 `palettes.ts` 新增纯数据常量 `THEME_PALETTE_SWATCH_ACCENTS` 并导出供内部组件使用）。
- 不改 `Dialog.tsx`/`Select.tsx`/`Input.tsx`/`FormField.tsx`/`SegmentedControl.tsx`/`Button.tsx`/`IconButton.tsx`/`select-search.tsx` 的源码与公开 API。
- 不做多套命名自定义方案、导入导出或账号同步；不做纯下拉版 `ThemePaletteSelect`（Q2 已选 A）。
- 不新增 `package.json` exports 子路径、不新增 CSS 文件、不引新依赖；不改版本号、不 push、不打 tag；不动既有未跟踪文件 `.nonllis/.gitignore`、`.openidea/`、`AGENTS.md`；不处理 `12-25-file-upload` 历史指针。

路径性质说明（不属于 Planned Paths 列表项）：`docs/src/ThemePaletteSelect.tsx` 与 `docs/src/CustomPaletteDialog.tsx` 两个路径为删除项；`CustomPaletteDialog.tsx`、两个组件测试与两个文档示例文件为新增项；其余为修改项。

## Planned Paths
- `src/theme/palettes.ts`
- `src/components/ui/CustomPaletteDialog.tsx`
- `src/components/ui/CustomPaletteDialog.test.tsx`
- `src/components/ui/ThemePaletteSelect.tsx`
- `src/components/ui/ThemePaletteSelect.test.tsx`
- `src/index.ts`
- `docs/src/ThemePaletteSelect.tsx`
- `docs/src/CustomPaletteDialog.tsx`
- `docs/src/App.tsx`
- `docs/src/index.css`
- `docs/src/examples/CustomPaletteDialogExample.tsx`
- `docs/src/examples/ThemePaletteSelectExample.tsx`
- `docs/src/components.ts`
- `llms.txt`
- `README.md`
- `CHANGELOG.md`
- `.nonllis/spec/theme-palettes.md`
- `.nonllis/spec/index.md`
- `vitest.config.ts`

## Acceptance Criteria
- [ ] `CustomPaletteDialog` 契约全部满足：受控 `open`/`onOpenChange`（取消按钮、Esc、遮罩点击/右上角关闭均触发 `onOpenChange(false)`）；默认 `initialMode='light'`、`storageKey='theme-palettes'`；`labels` 扁平浅合并（自定义字段标签同步反映到 `FormField` label 与错误前缀，`title`/`save`/`savedKeepOpen`/`colorPickerAria` 等函数与字符串键均可覆盖）；多实例 `useId` 生成的 input id 唯一且与 `label htmlFor` 对应。
- [ ] **内建会话重置**：消费方不传 `key` 反复 `open` 开关时，未保存草稿被丢弃并恢复各模式最后已保存值（含「上次有效预览」也回到已保存有效色，不残留上次非法输入时的旧预览）；同一打开会话内 light/dark 两组草稿互不污染；「恢复默认色」只改当前组草稿，保存前根元素配色不变。
- [ ] 校验与保存规则：单字段错误显示在 `FormField`（`role="alert"`）且 `Input` 有 `aria-invalid="true"` 与 `ring-1 ring-danger`；多字段关系错误单列 `role="alert"` 块；非法草稿预览回退上次有效色且保存按钮禁用；保存时另一组有未保存改动则保持打开并显示 `savedKeepOpen`；`localStorage.setItem` 抛错模拟 `persisted=false` 时显示存储告警并保持打开、内存配色生效；正常保存且无其他组改动时关闭弹层。
- [ ] 预览隔离与样式规范：修改草稿（未保存）时预览容器内部 `--bg`/`--accent` 等变量改变，而 `document.documentElement` 计算样式的 `--bg`/`--accent` 不变；源码中无 Tailwind 颜色字面量类、无 `dark:`、所有类完整字面量（含 `[color:var(...)]` 与伪元素变体）、`package.json` 与 lockfile 零 diff。
- [ ] `ThemePaletteSelect`（Q2A）契约满足：默认读 `'theme'`/`'theme-palettes'`（JSDoc/测试验证传入自定义 `themeStorageKey`/`paletteStorageKey` 时读取对应存储）；下拉 `width="auto"` 且 `aria-label` 随模式与配色名变化；4 个内置预设色点色值与 `THEME_PALETTE_SWATCH_ACCENTS` 一致、且该常量与从 `tokens.css` 原文解析出的各预设 `--accent` **逐一相等**（单测用 `import.meta.glob` 读 raw，不引 `node:fs`）；`custom` 项仅当前模式有已保存自定义时出现，`custom` 色点取 `customColors.accent`；内置切换调 `setPalette`，选 `custom` 成功调 `activateCustomPalette`、失败显示 `unavailableCustom`；`paletteNames` 只传一个键时其余 4 个键保留默认名；`lastWrite.persisted=false` 显示存储告警且可点关闭按钮消除，弹层打开期间外部不重复显示提示条；编辑按钮打开弹层、关闭后焦点回到编辑按钮；提示条非 `position: fixed` 且 `absolute` 不占文档流高度，桌面与 320px 页头模拟存储失败出现提示条时实测不撑破页头、下拉框不被推出页头、提示条矩形完整在视口内。
- [ ] 新增单测覆盖上述契约，窄跑新测试、主题相关测试与 `src/test/llms.test.ts` 全绿；无新增 Node 类型依赖或 `any`。
- [ ] 文档站迁移彻底：`docs/src/ThemePaletteSelect.tsx` 与 `docs/src/CustomPaletteDialog.tsx` 已删除，`docs/src/App.tsx` 从 `@non/ui` 导入并传 `non-ui-docs-theme`/`non-ui-docs-palettes`；`grep -rnE "docs-palette-|docs-custom-" docs/src` 零命中（存储键 `non-ui-docs-palettes` 不含连字符后缀，不误伤）；示例两页已注册 slug `custom-palette-dialog` 与 `theme-palette-select` 且文件命名与 `page()` 解析规则严格匹配。
- [ ] 五件套 + `theme-palettes.md` + `index.md` 同步完整且与真实默认值一致，`src/test/llms.test.ts` 通过；`agent-ui.md` 未改动。
- [ ] 在最后一次文件修改后以退出码 0 通过：`pnpm typecheck`、`pnpm test`、`pnpm -C docs build`。
- [ ] 浏览器实测（生产构建 `vite preview` 或 dev 服务，真实浏览器鼠标/键盘操作）：
  - **页头回归**：文档站首页/任一组件页页头的配色下拉与编辑按钮正常显示；四个内置预设切换立即改变整站配色并写入 localStorage（`non-ui-docs-palettes`），刷新后保持；切换明暗（页头 ThemeToggle）后下拉 `aria-label` 与当前组配色正确联动；页头窄屏 320px 下不重叠、不撑破页面。
  - `#/components/custom-palette-dialog` 直达加载：两个按钮分别打开浅色/深色编辑会话；改草稿色值时局部预览卡片实时变色而页面根背景/主色不变；输入非法 hex（如 `#zzzzzz`）出现字段错误、`aria-invalid` 与禁用保存；改成低对比组合出现关系错误；恢复合法值后保存成功，页头下拉出现/选中「自定义」并整站应用；另一组留未保存草稿时保存当前组弹层保持打开并显示提示，另一组保存或无改动时自动关闭；**无 `key` 情况下取消重开草稿恢复已保存值**；Esc 关闭焦点归还打开按钮。
  - `#/components/theme-palette-select` 直达加载：示例与页头两个 `ThemePaletteSelect` 同时存在时，在示例切换 `ocean`/`pine`/`amber`/`default`/`custom` 页头下拉选中值与整站 `data-palette-light`/`data-palette-dark` 实时同步一致（切明暗模式后各自组记忆正确）；示例内点编辑按钮打开弹层保存自定义后页头与示例下拉同步出现 `custom`；编辑弹层关闭后焦点回示例内编辑按钮；「还原为默认配色」按钮把两组预设还原为 `default` 后页头与示例同步回到默认紫。
  - **八组合与首屏继承回归**：`default`/`ocean`/`pine`/`amber` × 浅色/深色 8 组切换后正文可读、弹层（如下拉或 Dialog）继承正确配色（符合 `theme-palettes.md` 检查要求）。
  - **320px 与明暗主题**：320px 视口下两示例页 `scrollWidth <= 320`，`CustomPaletteDialog` 呈 bottom sheet 全宽贴底、内部字段输入与取色器不溢出、底部按钮可点；浅色与深色下提示/错误/预览文字清晰可读（无 hex 颜色类字面量）。
  - 实测完毕把文档站明暗与配色恢复为测试前状态，清理临时标签页与预览服务。全部结果与关键截图路径/数值记录到 `research/verification.md`。
- [ ] 通过独立只读评审（normal 跨 `src/`、`docs/` 与根目录文档；若首轮有问题，修复全量复验后另开全新独立上下文复审），随后 selective 本地提交（范围为实际 Planned Paths（含两个删除文件）+ 任务记录文件 `prd.md`/`task.json`/`research/verification.md`，提交正文含 `Task: 12-29-theme-palette-controls` 归属行），不 push、不打 tag；既有未跟踪文件保持原样未暂存。

## Decisions
- 用户已拍板 **Q1A + Q2A**：两个组件一起下沉，`ThemePaletteSelect` 采用内置编辑入口按钮、`CustomPaletteDialog` 与提示条的一体式组合件。
- 组件归属主题域规范 `theme-palettes.md` 而非 `agent-ui.md`，`index.md` 路径索引同步登记；根入口额外导出类型 `ThemeActivePalette`（纯类型非破坏）。
- 草稿会话重置采用「`open` 为真时才挂载内部会话子组件（受控 `open` 直接透传给 `AppDialog`）」的简单结构，无需 `session` 计数或外部 `key`，每次打开天然全新初始化草稿与 `lastValid`。
- 相比 docs 原型的有意调整（均为非破坏性库级收敛，文档站同步适配）：
  1. 存储键 props 可配且默认包内 `'theme'`/`'theme-palettes'`；
  2. 下拉触发器与选项统一放当前组模式小徽标结构（去掉原型仅靠 CSS 在触发器显示的 hack），徽标类含 `max-sm:hidden` 且触发器用 `max-w-24 sm:max-w-36`：窄屏 `<640px` 隐藏徽标让页头在 320px 下不溢出（DOM 与无障碍语义仍在），≥640px 常显；
  3. 持久化/不可用提示条锚定在组件下方 `absolute` 浮出（非 `position: fixed` 视口硬编码、不占文档流高度，避免在固定 `h-15` 页头内撑破与遮挡正文——首轮评审 major 意见修复）；
  4. 选项高亮直接用 `SelectItem` 内建样式（去掉重复自定义 outline）；
  5. 色点色值来自 `src/theme/palettes.ts` 数据常量并附 `tokens.css` 漂移锁测试，不写进 CSS hex 或 Tailwind 颜色类；
  6. 字段输入错误边框用 `ring-1 ring-danger`（避免无 twMerge 下覆盖 `INPUT_CLASS` 的 `border-border-strong`）。
- 版本策略：纯新增非破坏能力记录于 `CHANGELOG.md` `## Unreleased`，本任务不发版、不改 `0.11.0` 版本号。
- 色点 `tokens.css` 漂移锁测试采用 `import.meta.glob` `?raw` 读原文（不引 `node:fs`）。由于 Vitest 默认 `vitest:css-disable` 会把 `.css?raw` 替换为空串，在 `vitest.config.ts` 增加 `css: { include: [/tokens\.css/] }` 仅放行 `tokens.css` 的真实 Vite 处理；包源码与其他测试零 `.css` import，不受影响（全量 `pnpm test` 复核）。
