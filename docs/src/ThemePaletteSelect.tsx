import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  IconButton,
  IconSliders,
  IconX,
  Select,
  SelectItem,
  THEME_PALETTES,
  useTheme,
  useThemePalette,
  type ThemePalette,
} from '@non/ui'
import { CustomPaletteDialog } from './CustomPaletteDialog'

const MODE_STORAGE_KEY = 'non-ui-docs-theme'
const PALETTE_STORAGE_KEY = 'non-ui-docs-palettes'

const MODE_LABELS = {
  light: '浅色',
  dark: '深色',
} as const

type ResolvedTheme = keyof typeof MODE_LABELS
type PaletteOptionId = ThemePalette | 'custom'

const PALETTE_LABELS: Record<PaletteOptionId, string> = {
  default: '默认紫',
  ocean: '海蓝',
  pine: '松绿',
  amber: '暖橙',
  custom: '自定义',
}

const STORAGE_WARNING = '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。'
const UNAVAILABLE_CUSTOM = '当前模式还没有保存可用的自定义配色。'

function PaletteOption({
  palette,
  mode,
  customAccent,
}: {
  palette: PaletteOptionId
  mode: ResolvedTheme
  customAccent?: string
}) {
  const style =
    palette === 'custom' && customAccent
      ? ({ '--palette-swatch': customAccent } as CSSProperties)
      : undefined

  return (
    <span className="docs-palette-option">
      <span
        className="docs-palette-swatch"
        data-palette={palette}
        data-mode={mode}
        style={style}
        aria-hidden="true"
      />
      <span className="docs-palette-name">{PALETTE_LABELS[palette]}</span>
      <span className="docs-palette-mode">{MODE_LABELS[mode]}</span>
    </span>
  )
}

export function ThemePaletteSelect() {
  const { resolvedTheme } = useTheme(MODE_STORAGE_KEY)
  const {
    activePalettes,
    customPalettes,
    lastWrite,
    setPalette,
    activateCustomPalette,
  } = useThemePalette(PALETTE_STORAGE_KEY)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogSession, setDialogSession] = useState(0)
  const [dialogMode, setDialogMode] = useState<ResolvedTheme>(resolvedTheme)
  const [notice, setNotice] = useState<string | null>(null)
  const editorTriggerRef = useRef<HTMLButtonElement>(null)
  const hasOpenedDialogRef = useRef(false)

  const activePalette = activePalettes[resolvedTheme]
  const customColors = customPalettes[resolvedTheme]
  const modeLabel = MODE_LABELS[resolvedTheme]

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
    setNotice(lastWrite.persisted ? null : STORAGE_WARNING)
  }, [lastWrite])

  function openEditor() {
    setDialogMode(resolvedTheme)
    setDialogSession((session) => session + 1)
    setDialogOpen(true)
  }

  function handleValueChange(value: string) {
    if (value === 'custom') {
      const result = activateCustomPalette(resolvedTheme)
      if (!result.ok) {
        setNotice(UNAVAILABLE_CUSTOM)
      }
      return
    }

    const palette = THEME_PALETTES.find((candidate) => candidate === value)
    if (palette) setPalette(resolvedTheme, palette)
  }

  return (
    <div className="docs-palette-controls">
      <Select
        value={activePalette}
        onValueChange={handleValueChange}
        width="auto"
        aria-label={`配色：${modeLabel} · ${PALETTE_LABELS[activePalette]}`}
        className="docs-palette-trigger"
      >
        {THEME_PALETTES.map((palette) => (
          <SelectItem
            key={palette}
            value={palette}
            className="docs-palette-item"
            aria-selected={palette === activePalette}
          >
            <PaletteOption palette={palette} mode={resolvedTheme} />
          </SelectItem>
        ))}
        {customColors && (
          <SelectItem
            value="custom"
            className="docs-palette-item"
            aria-selected={activePalette === 'custom'}
          >
            <PaletteOption
              palette="custom"
              mode={resolvedTheme}
              customAccent={customColors.accent}
            />
          </SelectItem>
        )}
      </Select>
      <IconButton
        ref={editorTriggerRef}
        aria-label="编辑自定义配色"
        title="编辑自定义配色"
        variant="ghost"
        onClick={openEditor}
      >
        <IconSliders size={16} />
      </IconButton>
      {!dialogOpen && notice && (
        <div className="docs-palette-notice" role="status" aria-live="polite">
          <span>{notice}</span>
          <IconButton
            aria-label="关闭配色提示"
            size="sm"
            variant="ghost"
            onClick={() => setNotice(null)}
          >
            <IconX size={14} />
          </IconButton>
        </div>
      )}
      <CustomPaletteDialog
        key={dialogSession}
        open={dialogOpen}
        initialMode={dialogMode}
        storageKey={PALETTE_STORAGE_KEY}
        onOpenChange={setDialogOpen}
      />
    </div>
  )
}
