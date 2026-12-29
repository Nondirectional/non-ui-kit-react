import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { cn } from '../../cn'
import { DEFAULT_CUSTOM_PALETTES, resolveCustomPalette } from '../../theme/customPalette'
import type { CustomPaletteColors, ThemePaletteMode } from '../../theme/customPalette'
import { DEFAULT_PALETTE_STORAGE_KEY } from '../../theme/palettes'
import type { ThemeCustomPalettes } from '../../theme/palettes'
import { useThemePalette } from '../../theme/useThemePalette'
import { AppDialog } from './Dialog'
import { Button } from './Button'
import { FormField } from './FormField'
import { Input } from './Input'
import { SegmentedControl, SegmentedControlItem } from './SegmentedControl'

export interface CustomPaletteDialogLabels {
  /** 对话框标题（默认 '编辑自定义配色'） */
  title: string
  /** 顶部说明文案（默认 '保存仅启用当前模式的自定义配色，另一组草稿会保留。'） */
  description: string
  /** 浅色组标签（默认 '浅色'） */
  lightMode: string
  /** 深色组标签（默认 '深色'） */
  darkMode: string
  /** 明暗模式切换组 aria-label（默认 '编辑明暗模式'） */
  modeGroupAriaLabel: string
  /** 恢复默认色按钮文案（默认 '恢复默认色'） */
  reset: string
  /** 取消按钮文案（默认 '取消'） */
  cancel: string
  /** 保存按钮文案（默认 (m) => `保存${m}`，参数为当前模式标签） */
  save: (modeLabel: string) => string
  /** 主色字段标签（默认 '主色'） */
  accentField: string
  /** 页面背景字段标签（默认 '页面背景'） */
  backgroundField: string
  /** 卡片背景字段标签（默认 '卡片背景'） */
  surfaceField: string
  /** 原生取色器 aria-label（默认 (l) => `${l}取色器`，参数为字段标签） */
  colorPickerAria: (fieldLabel: string) => string
  /** 草稿未通过校验提示（默认 '当前草稿未通过校验，预览保留上次有效配色，修正后才能保存。'） */
  invalidNotice: string
  /** 关系问题列表标题（默认 '配色组合需要调整：'） */
  issuesTitle: string
  /** 存储写入失败提示（默认 '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。'） */
  storageWarning: string
  /** 保存校验失败兜底文案（默认 '保存失败，请检查当前配色后重试。'） */
  saveError: string
  /** 当前组已保存但另一组草稿未保存时提示（默认 (m) => `已保存${m}自定义配色，另一组草稿尚未保存。`） */
  savedKeepOpen: (modeLabel: string) => string
  /** 预览容器 aria-label（默认 '配色预览'） */
  previewAriaLabel: string
  /** 草稿有效时预览标题（默认 '实时预览'） */
  previewTitle: string
  /** 草稿非法时预览标题（默认 '上次有效预览'） */
  lastValidPreviewTitle: string
  /** 预览卡片标题（默认 '卡片标题'） */
  previewCardTitle: string
  /** 预览卡片正文（默认 '正文与次要文字在页面和卡片上保持清晰可读。'） */
  previewCardText: string
  /** 预览主操作示意文案（默认 '主要操作'） */
  previewPrimaryAction: string
  /** 预览焦点示意文案（默认 '焦点标记'） */
  previewFocusLabel: string
}

export interface CustomPaletteDialogProps {
  /** 受控打开态（必传，组件始终受控） */
  open: boolean
  /** 打开态变化回调（取消按钮、Esc、遮罩、右上角关闭及保存完成时触发） */
  onOpenChange: (open: boolean) => void
  /** 每次打开新会话时默认选中的编辑明暗组，默认 'light' */
  initialMode?: ThemePaletteMode
  /** 配色存储键，默认 'theme-palettes' */
  storageKey?: string
  /** 覆盖默认简体中文文案（扁平 Partial，{ ...DEFAULT_LABELS, ...labels } 浅合并） */
  labels?: Partial<CustomPaletteDialogLabels>
  /** 只追加对话框正文内容容器的布局类 */
  className?: string
}

type PaletteField = keyof CustomPaletteColors

interface PreviewState {
  tokens: Record<string, string>
  colors: CustomPaletteColors
}

const FIELDS: readonly PaletteField[] = ['accent', 'background', 'surface']

const DEFAULT_LABELS: CustomPaletteDialogLabels = {
  title: '编辑自定义配色',
  description: '保存仅启用当前模式的自定义配色，另一组草稿会保留。',
  lightMode: '浅色',
  darkMode: '深色',
  modeGroupAriaLabel: '编辑明暗模式',
  reset: '恢复默认色',
  cancel: '取消',
  save: (modeLabel) => `保存${modeLabel}`,
  accentField: '主色',
  backgroundField: '页面背景',
  surfaceField: '卡片背景',
  colorPickerAria: (fieldLabel) => `${fieldLabel}取色器`,
  invalidNotice: '当前草稿未通过校验，预览保留上次有效配色，修正后才能保存。',
  issuesTitle: '配色组合需要调整：',
  storageWarning: '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。',
  saveError: '保存失败，请检查当前配色后重试。',
  savedKeepOpen: (modeLabel) => `已保存${modeLabel}自定义配色，另一组草稿尚未保存。`,
  previewAriaLabel: '配色预览',
  previewTitle: '实时预览',
  lastValidPreviewTitle: '上次有效预览',
  previewCardTitle: '卡片标题',
  previewCardText: '正文与次要文字在页面和卡片上保持清晰可读。',
  previewPrimaryAction: '主要操作',
  previewFocusLabel: '焦点标记',
}

function copyColors(colors: CustomPaletteColors): CustomPaletteColors {
  return {
    accent: colors.accent,
    background: colors.background,
    surface: colors.surface,
  }
}

function createPreview(mode: ThemePaletteMode, colors: CustomPaletteColors): PreviewState {
  const resolved = resolveCustomPalette(mode, colors)
  if (resolved.ok) {
    return { tokens: { ...resolved.tokens }, colors: copyColors(resolved.colors) }
  }
  const defaults = resolveCustomPalette(mode, DEFAULT_CUSTOM_PALETTES[mode])
  if (defaults.ok) {
    return { tokens: { ...defaults.tokens }, colors: copyColors(defaults.colors) }
  }
  return { tokens: {}, colors: copyColors(DEFAULT_CUSTOM_PALETTES[mode]) }
}

function toPickerColor(value: string, fallback: string): string {
  const trimmed = value.trim()
  if (/^#?[0-9a-f]{6}$/i.test(trimmed)) {
    return `#${trimmed.replace(/^#/, '')}`.toLowerCase()
  }
  return fallback.toLowerCase()
}

function colorsMatch(left: CustomPaletteColors, right: CustomPaletteColors): boolean {
  return (
    left.accent === right.accent &&
    left.background === right.background &&
    left.surface === right.surface
  )
}

type PaletteApi = ReturnType<typeof useThemePalette>

interface SessionProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialMode: ThemePaletteMode
  customPalettes: ThemeCustomPalettes
  saveCustomPalette: PaletteApi['saveCustomPalette']
  className?: string
  labels: CustomPaletteDialogLabels
}

/**
 * 单次打开会话：仅在 CustomPaletteDialog 的 open 为真时挂载，随 open 变假卸载，
 * 因此每次重新打开都会重新初始化草稿与 lastValid（天然丢弃未保存草稿，无需外部 key）。
 */
function CustomPaletteDialogSession({
  open,
  onOpenChange,
  initialMode,
  customPalettes,
  saveCustomPalette,
  className,
  labels,
}: SessionProps) {
  const [editingMode, setEditingMode] = useState<ThemePaletteMode>(initialMode)
  const [drafts, setDrafts] = useState<Record<ThemePaletteMode, CustomPaletteColors>>(() => ({
    light: copyColors(customPalettes.light ?? DEFAULT_CUSTOM_PALETTES.light),
    dark: copyColors(customPalettes.dark ?? DEFAULT_CUSTOM_PALETTES.dark),
  }))
  const [lastValid, setLastValid] = useState<Record<ThemePaletteMode, PreviewState>>(() => ({
    light: createPreview('light', customPalettes.light ?? DEFAULT_CUSTOM_PALETTES.light),
    dark: createPreview('dark', customPalettes.dark ?? DEFAULT_CUSTOM_PALETTES.dark),
  }))
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const idBase = useId().replace(/:/g, '')

  const fieldLabels: Record<PaletteField, string> = {
    accent: labels.accentField,
    background: labels.backgroundField,
    surface: labels.surfaceField,
  }
  const modeLabel = editingMode === 'light' ? labels.lightMode : labels.darkMode

  const currentDraft = drafts[editingMode]
  const resolution = resolveCustomPalette(editingMode, currentDraft)
  const currentPreview = resolution.ok
    ? { tokens: resolution.tokens, colors: resolution.colors }
    : lastValid[editingMode]
  const previewStyle = {
    ...currentPreview.tokens,
    colorScheme: editingMode,
  } as CSSProperties

  const fieldErrors: Partial<Record<PaletteField, string[]>> = {}
  const relationshipIssues: { fields: readonly PaletteField[]; message: string }[] = []
  if (!resolution.ok) {
    for (const issue of resolution.issues) {
      if (issue.fields.length === 1) {
        const field = issue.fields[0]
        fieldErrors[field] = [...(fieldErrors[field] ?? []), issue.message]
      } else {
        relationshipIssues.push({ fields: issue.fields, message: issue.message })
      }
    }
  }

  function withFieldContext(fields: readonly PaletteField[], message: string): string {
    if (fields.some((field) => message.includes(fieldLabels[field]))) {
      return message
    }
    const fieldNames = fields.map((field) => fieldLabels[field])
    return fieldNames.length > 0 ? `${fieldNames.join('、')}：${message}` : message
  }

  function hasUnsavedChanges(mode: ThemePaletteMode): boolean {
    const draft = drafts[mode]
    const baseline = customPalettes[mode] ?? DEFAULT_CUSTOM_PALETTES[mode]
    const resolvedDraft = resolveCustomPalette(mode, draft)
    const resolvedBaseline = resolveCustomPalette(mode, baseline)
    if (!resolvedDraft.ok || !resolvedBaseline.ok) return true
    return !colorsMatch(resolvedDraft.colors, resolvedBaseline.colors)
  }

  function updateDraft(mode: ThemePaletteMode, nextDraft: CustomPaletteColors) {
    setDrafts((previous) => ({ ...previous, [mode]: nextDraft }))
    const resolved = resolveCustomPalette(mode, nextDraft)
    if (resolved.ok) {
      setLastValid((previous) => ({
        ...previous,
        [mode]: { tokens: { ...resolved.tokens }, colors: copyColors(resolved.colors) },
      }))
    }
    setSaveStatus(null)
    setSaveError(null)
  }

  function handleFieldChange(field: PaletteField, value: string) {
    updateDraft(editingMode, { ...currentDraft, [field]: value })
  }

  function handleModeChange(value: string) {
    if (value === 'light' || value === 'dark') {
      setEditingMode(value)
      setSaveError(null)
    }
  }

  function handleReset() {
    updateDraft(editingMode, copyColors(DEFAULT_CUSTOM_PALETTES[editingMode]))
  }

  function handleSave() {
    if (!resolution.ok) return

    const result = saveCustomPalette(editingMode, currentDraft)
    if (!result.ok) {
      setSaveError(labels.saveError)
      return
    }

    setSaveError(null)
    const otherMode: ThemePaletteMode = editingMode === 'light' ? 'dark' : 'light'
    const keepOpen = hasUnsavedChanges(otherMode)
    if (result.persisted) {
      setStorageWarning(null)
      setSaveStatus(keepOpen ? labels.savedKeepOpen(modeLabel) : null)
      if (!keepOpen) onOpenChange(false)
    } else {
      setStorageWarning(labels.storageWarning)
      setSaveStatus(null)
    }
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={labels.title}
      width="md"
      footer={
        <>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {labels.cancel}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!resolution.ok}
            onClick={handleSave}
          >
            {labels.save(modeLabel)}
          </Button>
        </>
      }
    >
      <div className={cn('space-y-4', className)}>
        <p className="text-xs leading-5 text-fg-muted">{labels.description}</p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            aria-label={labels.modeGroupAriaLabel}
            value={editingMode}
            onValueChange={handleModeChange}
          >
            <SegmentedControlItem value="light">{labels.lightMode}</SegmentedControlItem>
            <SegmentedControlItem value="dark">{labels.darkMode}</SegmentedControlItem>
          </SegmentedControl>
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            {labels.reset}
          </Button>
        </div>

        {!resolution.ok && (
          <div className="space-y-1.5">
            <p
              role="status"
              className="rounded-md border border-border bg-surface-hover px-2.5 py-2 text-xs leading-5 text-fg"
            >
              {labels.invalidNotice}
            </p>
            {relationshipIssues.length > 0 && (
              <div
                role="alert"
                className="rounded-md border border-border bg-surface px-2.5 py-2 text-xs leading-5 text-fg"
              >
                <p className="font-medium">{labels.issuesTitle}</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {relationshipIssues.map((issue, index) => (
                    <li key={`${issue.fields.join('-')}-${index}`}>
                      {withFieldContext(issue.fields, issue.message)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3">
          {FIELDS.map((field) => {
            const fieldLabel = fieldLabels[field]
            const inputId = `${idBase}-${editingMode}-${field}`
            const fieldError = fieldErrors[field]
              ?.map((message) => withFieldContext([field], message))
              .join('；')
            return (
              <FormField
                key={field}
                label={fieldLabel}
                htmlFor={inputId}
                error={fieldError}
              >
                <div className="flex items-stretch gap-2">
                  <input
                    type="color"
                    aria-label={labels.colorPickerAria(fieldLabel)}
                    className="h-10 w-11 shrink-0 cursor-pointer rounded-md border border-border-strong bg-surface p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0 [&::-moz-color-swatch]:rounded-sm [&::-moz-color-swatch]:border-0"
                    value={toPickerColor(
                      currentDraft[field],
                      lastValid[editingMode].colors[field],
                    )}
                    onChange={(event) => handleFieldChange(field, event.target.value)}
                  />
                  <Input
                    id={inputId}
                    value={currentDraft[field]}
                    onChange={(event) => handleFieldChange(field, event.target.value)}
                    placeholder="#863BFF"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-invalid={fieldError ? true : undefined}
                    className={cn('min-w-0 flex-1 font-mono', fieldError && 'ring-1 ring-danger')}
                  />
                </div>
              </FormField>
            )
          })}
        </div>

        <section
          aria-label={labels.previewAriaLabel}
          style={previewStyle}
          className="rounded-md border border-[color:var(--border)] bg-[color:var(--bg)] p-3 text-[color:var(--fg)]"
        >
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[color:var(--fg-muted)]">
            <span>{resolution.ok ? labels.previewTitle : labels.lastValidPreviewTitle}</span>
            <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[color:var(--fg)]">
              {modeLabel}
            </span>
          </div>
          <div className="grid gap-1.5 rounded-sm border border-[color:var(--border)] bg-[color:var(--surface)] p-3 text-[color:var(--fg)]">
            <p className="text-sm font-semibold text-[color:var(--fg)]">{labels.previewCardTitle}</p>
            <p className="text-xs leading-5 text-[color:var(--fg-muted)]">{labels.previewCardText}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-md bg-[color:var(--accent)] px-2.5 py-1 text-[color:var(--accent-fg)]">
                {labels.previewPrimaryAction}
              </span>
              <span className="rounded-sm px-1 py-0.5 text-[color:var(--fg)] ring-2 ring-[color:var(--focus)]">
                {labels.previewFocusLabel}
              </span>
            </div>
          </div>
        </section>

        {(storageWarning ?? saveStatus) && (
          <p
            role="status"
            className="rounded-md border border-border bg-surface-hover px-2.5 py-2 text-xs leading-5 text-fg"
          >
            {storageWarning ?? saveStatus}
          </p>
        )}
        {saveError && (
          <p
            role="alert"
            className="rounded-md border border-border bg-surface px-2.5 py-2 text-xs leading-5 text-danger"
          >
            {saveError}
          </p>
        )}
      </div>
    </AppDialog>
  )
}

/**
 * 自定义配色编辑弹层（受控 `open` / `onOpenChange`）：
 * 分别编辑浅色与深色各一组主色 / 页面背景 / 卡片背景，草稿通过对比度与格式校验后
 * 可保存为自定义配色并立即应用到对应明暗组；切组只改编辑对象与局部预览，不改页面当前明暗。
 *
 * - 每次 `open` 假 → 真重新初始化会话：上次未保存草稿与临时预览全部丢弃，恢复各模式
 *   最后已保存值（或默认紫色值），调用方无需传 `key` 重挂载。
 * - 保存当前组时若另一组有未保存草稿，弹层保持打开并提示，另一组草稿不被提交。
 * - 存储不可写（`persisted === false`）时当前页内存配色仍生效并显示存储告警。
 * - 同页面多个配色控件请共享同一个 `storageKey`（根元素 `data-palette-*` 为全局单载体，
 *   相同 key 的实例经内部 store 自动同步）。
 */
export function CustomPaletteDialog({
  open,
  onOpenChange,
  initialMode = 'light',
  storageKey = DEFAULT_PALETTE_STORAGE_KEY,
  labels,
  className,
}: CustomPaletteDialogProps) {
  const { customPalettes, saveCustomPalette } = useThemePalette(storageKey)
  const mergedLabels: CustomPaletteDialogLabels = { ...DEFAULT_LABELS, ...labels }

  // AppDialog 不含 Dialog.Trigger，Radix 默认 onCloseAutoFocus 会落空；
  // 在打开渲染提交前捕获当前焦点元素（打开者），关闭后下一帧归还焦点。
  const openerRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(open)
  if (open && !wasOpenRef.current) {
    openerRef.current =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
  }
  wasOpenRef.current = open

  useEffect(() => {
    if (open) return
    const opener = openerRef.current
    if (!opener) return
    const frame = requestAnimationFrame(() => {
      if (opener.isConnected) opener.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [open])

  if (!open) return null

  return (
    <CustomPaletteDialogSession
      open={open}
      onOpenChange={onOpenChange}
      initialMode={initialMode}
      customPalettes={customPalettes}
      saveCustomPalette={saveCustomPalette}
      className={className}
      labels={mergedLabels}
    />
  )
}
