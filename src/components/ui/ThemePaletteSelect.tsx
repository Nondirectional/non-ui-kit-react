import { useEffect, useRef, useState } from 'react'
import { cn } from '../../cn'
import { IconSliders, IconX } from '../../icons'
import { DEFAULT_THEME_STORAGE_KEY, useTheme } from '../../theme/useTheme'
import { useThemePalette } from '../../theme/useThemePalette'
import {
  DEFAULT_PALETTE_STORAGE_KEY,
  THEME_PALETTE_SWATCH_ACCENTS,
  THEME_PALETTES,
} from '../../theme/palettes'
import type { ThemeActivePalette } from '../../theme/palettes'
import { CustomPaletteDialog } from './CustomPaletteDialog'
import { IconButton } from './IconButton'
import { Select, SelectItem } from './Select'

export interface ThemePaletteSelectLabels {
  /** 预设/自定义显示名（嵌套 Partial 字典，逐键合并，单传一个键不丢其余默认名） */
  paletteNames: Partial<Record<ThemeActivePalette, string>>
  /** 浅色组模式标签（默认 '浅色'） */
  lightMode: string
  /** 深色组模式标签（默认 '深色'） */
  darkMode: string
  /** 编辑入口按钮 aria-label 与 title（默认 '编辑自定义配色'） */
  editAriaLabel: string
  /** 未保存可用自定义配色时提示（默认 '当前模式还没有保存可用的自定义配色。'） */
  unavailableCustom: string
  /** 存储写入失败提示（默认 '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。'） */
  storageWarning: string
  /** 关闭提示按钮 aria-label（默认 '关闭配色提示'） */
  noticeCloseAriaLabel: string
  /** 下拉可访问名称（默认 (m, p) => `配色：${m} · ${p}`） */
  selectAriaLabel: (modeLabel: string, paletteLabel: string) => string
}

export interface ThemePaletteSelectProps {
  /** 明暗模式存储键，默认 'theme' */
  themeStorageKey?: string
  /** 配色存储键，默认 'theme-palettes' */
  paletteStorageKey?: string
  /** 覆盖默认简体中文文案；paletteNames 逐键浅合并 */
  labels?: Partial<ThemePaletteSelectLabels>
  /** 只追加外层容器布局类 */
  className?: string
}

const DEFAULT_LABELS: Omit<ThemePaletteSelectLabels, 'paletteNames'> & {
  paletteNames: Record<ThemeActivePalette, string>
} = {
  paletteNames: {
    default: '默认紫',
    ocean: '海蓝',
    pine: '松绿',
    amber: '暖橙',
    custom: '自定义',
  },
  lightMode: '浅色',
  darkMode: '深色',
  editAriaLabel: '编辑自定义配色',
  unavailableCustom: '当前模式还没有保存可用的自定义配色。',
  storageWarning: '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。',
  noticeCloseAriaLabel: '关闭配色提示',
  selectAriaLabel: (modeLabel, paletteLabel) => `配色：${modeLabel} · ${paletteLabel}`,
}

function renderOption(
  paletteLabel: string,
  modeLabel: string,
  swatchColor: string,
) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span
        aria-hidden="true"
        className="size-3 shrink-0 rounded-full border border-border-strong"
        style={{ backgroundColor: swatchColor }}
      />
      <span className="min-w-0 truncate">{paletteLabel}</span>
      <span className="shrink-0 rounded-full border border-border bg-surface-hover px-1 py-0.5 text-[11px] leading-none text-fg max-sm:hidden">
        {modeLabel}
      </span>
    </span>
  )
}

/**
 * 主题配色选择器（一体式）：内置预设下拉 + 「编辑自定义配色」入口按钮 +
 * 自定义配色弹层 `CustomPaletteDialog` + 存储状态提示条。
 *
 * - 下拉只修改当前实际明暗组（浅色或深色）记住的预设；`custom` 选项仅在当前组已有
 *   保存的自定义颜色时出现；切换或保存时写入 `paletteStorageKey` 并应用到 `<html>`。
 * - `themeStorageKey` 默认 `'theme'`、`paletteStorageKey` 默认 `'theme-palettes'`。
 *   同一页面多处使用时请传相同的 key：内部 `useTheme` / `useThemePalette` store 会让同 key
 *   实例自动同步，而 `<html>.dark` 与 `data-palette-*` 为全局单载体。
 * - 持久化/不可用提示以 absolute 锚定在控件下方浮出（非 fixed 定位、不占文档流高度，不撑破固定高度页头），弹层打开期间不显示。
 * - 弹层打开与关闭不依赖外部 `key`：每次打开自动读取最新已保存草稿；关闭后焦点回到编辑按钮。
 */
export function ThemePaletteSelect({
  themeStorageKey,
  paletteStorageKey,
  labels,
  className,
}: ThemePaletteSelectProps) {
  const themeKey = themeStorageKey ?? DEFAULT_THEME_STORAGE_KEY
  const paletteKey = paletteStorageKey ?? DEFAULT_PALETTE_STORAGE_KEY

  const { resolvedTheme } = useTheme(themeKey)
  const {
    activePalettes,
    customPalettes,
    lastWrite,
    setPalette,
    activateCustomPalette,
  } = useThemePalette(paletteKey)

  const paletteNames: Record<ThemeActivePalette, string> = {
    ...DEFAULT_LABELS.paletteNames,
    ...labels?.paletteNames,
  }
  const mergedLabels = { ...DEFAULT_LABELS, ...labels, paletteNames }

  const activePalette = activePalettes[resolvedTheme]
  const customColors = customPalettes[resolvedTheme]
  const modeLabel = resolvedTheme === 'light' ? mergedLabels.lightMode : mergedLabels.darkMode

  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'light' | 'dark'>(resolvedTheme)
  const [notice, setNotice] = useState<string | null>(null)
  const editorTriggerRef = useRef<HTMLButtonElement>(null)
  const hasOpenedDialogRef = useRef(false)

  useEffect(() => {
    if (dialogOpen) {
      hasOpenedDialogRef.current = true
      return
    }
    if (!hasOpenedDialogRef.current) return
    hasOpenedDialogRef.current = false
    const frame = requestAnimationFrame(() => editorTriggerRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [dialogOpen])

  useEffect(() => {
    if (!lastWrite) return
    setNotice(lastWrite.persisted ? null : mergedLabels.storageWarning)
  }, [lastWrite, mergedLabels.storageWarning])

  function openEditor() {
    setDialogMode(resolvedTheme)
    setDialogOpen(true)
  }

  function handleValueChange(value: string) {
    if (value === 'custom') {
      const result = activateCustomPalette(resolvedTheme)
      if (!result.ok) {
        setNotice(mergedLabels.unavailableCustom)
      }
      return
    }

    const palette = THEME_PALETTES.find((candidate) => candidate === value)
    if (palette) setPalette(resolvedTheme, palette)
  }

  return (
    <div className={cn('relative flex min-w-0 flex-col gap-2', className)}>
      <div className="flex min-w-0 items-center gap-1">
        <Select
          value={activePalette}
          onValueChange={handleValueChange}
          width="auto"
          aria-label={mergedLabels.selectAriaLabel(modeLabel, paletteNames[activePalette])}
          className="max-w-24 min-w-0 sm:max-w-36"
        >
          {THEME_PALETTES.map((palette) => (
            <SelectItem key={palette} value={palette} aria-selected={palette === activePalette}>
              {renderOption(
                paletteNames[palette],
                modeLabel,
                THEME_PALETTE_SWATCH_ACCENTS[palette][resolvedTheme],
              )}
            </SelectItem>
          ))}
          {customColors && (
            <SelectItem value="custom" aria-selected={activePalette === 'custom'}>
              {renderOption(paletteNames.custom, modeLabel, customColors.accent)}
            </SelectItem>
          )}
        </Select>
        <IconButton
          ref={editorTriggerRef}
          aria-label={mergedLabels.editAriaLabel}
          title={mergedLabels.editAriaLabel}
          variant="ghost"
          onClick={openEditor}
        >
          <IconSliders size={16} aria-hidden />
        </IconButton>
      </div>
      {!dialogOpen && notice && (
        <div
          role="status"
          aria-live="polite"
          className="absolute right-0 top-full z-50 mt-2 flex w-56 max-w-full items-start gap-2 rounded-md border border-border-strong bg-surface px-3 py-2 text-xs leading-5 text-fg shadow-card"
        >
          <span className="min-w-0 flex-1">{notice}</span>
          <IconButton
            aria-label={mergedLabels.noticeCloseAriaLabel}
            size="sm"
            variant="ghost"
            onClick={() => setNotice(null)}
          >
            <IconX size={14} aria-hidden />
          </IconButton>
        </div>
      )}
      <CustomPaletteDialog
        open={dialogOpen}
        initialMode={dialogMode}
        storageKey={paletteKey}
        onOpenChange={setDialogOpen}
      />
    </div>
  )
}
