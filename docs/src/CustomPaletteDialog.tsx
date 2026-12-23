import { useId, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  AppDialog,
  Button,
  DEFAULT_CUSTOM_PALETTES,
  FormField,
  Input,
  SegmentedControl,
  SegmentedControlItem,
  resolveCustomPalette,
  useThemePalette,
  type CustomPaletteColors,
} from '@non/ui'

type PaletteMode = 'light' | 'dark'
type PaletteField = keyof CustomPaletteColors

interface CustomPaletteDialogProps {
  open: boolean
  initialMode: PaletteMode
  storageKey: string
  onOpenChange: (open: boolean) => void
}

interface PreviewState {
  tokens: Record<string, string>
  colors: CustomPaletteColors
}

const FIELDS: readonly PaletteField[] = ['accent', 'background', 'surface']

const MODE_LABELS: Record<PaletteMode, string> = {
  light: '浅色',
  dark: '深色',
}

const FIELD_LABELS: Record<PaletteField, string> = {
  accent: '主色',
  background: '页面背景',
  surface: '卡片背景',
}

const STORAGE_WARNING = '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。'
const SAVE_ERROR = '保存失败，请检查当前配色后重试。'

function copyColors(colors: CustomPaletteColors): CustomPaletteColors {
  return {
    accent: colors.accent,
    background: colors.background,
    surface: colors.surface,
  }
}

function createPreview(mode: PaletteMode, colors: CustomPaletteColors): PreviewState {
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

function withFieldContext(fields: readonly PaletteField[], message: string): string {
  if (fields.some((field) => message.includes(FIELD_LABELS[field]))) {
    return message
  }
  const labels = fields.map((field) => FIELD_LABELS[field])
  return labels.length > 0 ? `${labels.join('、')}：${message}` : message
}

export function CustomPaletteDialog({
  open,
  initialMode,
  storageKey,
  onOpenChange,
}: CustomPaletteDialogProps) {
  const { customPalettes, saveCustomPalette } = useThemePalette(storageKey)
  const [editingMode, setEditingMode] = useState<PaletteMode>(initialMode)
  const [drafts, setDrafts] = useState<Record<PaletteMode, CustomPaletteColors>>(() => ({
    light: copyColors(customPalettes.light ?? DEFAULT_CUSTOM_PALETTES.light),
    dark: copyColors(customPalettes.dark ?? DEFAULT_CUSTOM_PALETTES.dark),
  }))
  const [lastValid, setLastValid] = useState<Record<PaletteMode, PreviewState>>(() => ({
    light: createPreview(
      'light',
      customPalettes.light ?? DEFAULT_CUSTOM_PALETTES.light,
    ),
    dark: createPreview('dark', customPalettes.dark ?? DEFAULT_CUSTOM_PALETTES.dark),
  }))
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const idBase = useId().replace(/:/g, '')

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

  function hasUnsavedChanges(mode: PaletteMode): boolean {
    const draft = drafts[mode]
    const baseline = customPalettes[mode] ?? DEFAULT_CUSTOM_PALETTES[mode]
    const resolvedDraft = resolveCustomPalette(mode, draft)
    const resolvedBaseline = resolveCustomPalette(mode, baseline)
    if (!resolvedDraft.ok || !resolvedBaseline.ok) return true
    return !colorsMatch(resolvedDraft.colors, resolvedBaseline.colors)
  }

  function updateDraft(mode: PaletteMode, nextDraft: CustomPaletteColors) {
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
      setSaveError(SAVE_ERROR)
      return
    }

    setSaveError(null)
    const otherMode: PaletteMode = editingMode === 'light' ? 'dark' : 'light'
    const keepOpen = hasUnsavedChanges(otherMode)
    if (result.persisted) {
      setStorageWarning(null)
      setSaveStatus(
        keepOpen
          ? `已保存${MODE_LABELS[editingMode]}自定义配色，另一组草稿尚未保存。`
          : null,
      )
    } else {
      setStorageWarning(STORAGE_WARNING)
      setSaveStatus(null)
    }

    if (!keepOpen) onOpenChange(false)
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="编辑自定义配色"
      footer={
        <>
          <Button type="button" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!resolution.ok}
            onClick={handleSave}
          >
            保存{MODE_LABELS[editingMode]}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-xs leading-5 text-fg-muted">
          保存仅启用当前模式的自定义配色，另一组草稿会保留。
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            aria-label="编辑明暗模式"
            value={editingMode}
            onValueChange={handleModeChange}
          >
            <SegmentedControlItem value="light">浅色</SegmentedControlItem>
            <SegmentedControlItem value="dark">深色</SegmentedControlItem>
          </SegmentedControl>
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            恢复默认色
          </Button>
        </div>

        {!resolution.ok && (
          <div className="space-y-1.5">
            <p className="docs-custom-invalid-note" role="status">
              当前草稿未通过校验，预览保留上次有效配色，修正后才能保存。
            </p>
            {relationshipIssues.length > 0 && (
              <div className="docs-custom-issues" role="alert">
                <p className="font-medium">配色组合需要调整：</p>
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
            const fieldLabel = FIELD_LABELS[field]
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
                className="docs-custom-field"
              >
                <div className="flex items-stretch gap-2">
                  <input
                    type="color"
                    aria-label={`${fieldLabel}取色器`}
                    className="docs-custom-color-picker"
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
                    className="min-w-0 flex-1 font-mono"
                  />
                </div>
              </FormField>
            )
          })}
        </div>

        <section aria-label="配色预览" className="docs-custom-preview" style={previewStyle}>
          <div className="docs-custom-preview-head">
            <span>{resolution.ok ? '实时预览' : '上次有效预览'}</span>
            <span className="docs-custom-preview-mode">{MODE_LABELS[editingMode]}</span>
          </div>
          <div className="docs-custom-preview-card">
            <p className="docs-custom-preview-title">卡片标题</p>
            <p className="docs-custom-preview-text">正文与次要文字在页面和卡片上保持清晰可读。</p>
            <div className="docs-custom-preview-actions">
              <span className="docs-custom-preview-button">主要操作</span>
              <span className="docs-custom-preview-focus">焦点标记</span>
            </div>
          </div>
        </section>

        {(storageWarning ?? saveStatus) && (
          <p className="docs-custom-notice" role="status">
            {storageWarning ?? saveStatus}
          </p>
        )}
        {saveError && (
          <p className="docs-custom-issues" role="alert">
            {saveError}
          </p>
        )}
      </div>
    </AppDialog>
  )
}
