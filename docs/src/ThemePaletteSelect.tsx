import {
  Select,
  SelectItem,
  THEME_PALETTES,
  useTheme,
  useThemePalette,
  type ThemePalette,
} from '@non/ui'

const MODE_STORAGE_KEY = 'non-ui-docs-theme'
const PALETTE_STORAGE_KEY = 'non-ui-docs-palettes'

const MODE_LABELS = {
  light: '浅色',
  dark: '深色',
} as const

const PALETTE_LABELS: Record<ThemePalette, string> = {
  default: '默认紫',
  ocean: '海蓝',
  pine: '松绿',
  amber: '暖橙',
}

type ResolvedTheme = keyof typeof MODE_LABELS

function PaletteOption({ palette, mode }: { palette: ThemePalette; mode: ResolvedTheme }) {
  return (
    <span className="docs-palette-option">
      <span
        className="docs-palette-swatch"
        data-palette={palette}
        data-mode={mode}
        aria-hidden="true"
      />
      <span className="docs-palette-name">{PALETTE_LABELS[palette]}</span>
      <span className="docs-palette-mode">{MODE_LABELS[mode]}</span>
    </span>
  )
}

export function ThemePaletteSelect() {
  const { resolvedTheme } = useTheme(MODE_STORAGE_KEY)
  const { palettes, setPalette } = useThemePalette(PALETTE_STORAGE_KEY)
  const activePalette = palettes[resolvedTheme]
  const modeLabel = MODE_LABELS[resolvedTheme]

  function handleValueChange(value: string) {
    const palette = THEME_PALETTES.find((candidate) => candidate === value)
    if (palette) setPalette(resolvedTheme, palette)
  }

  return (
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
    </Select>
  )
}
