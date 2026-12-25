import { ThemeSwitcher, useTheme, useThemePalette } from '@non/ui'

export default function ThemeSwitcherExample() {
  const { theme, resolvedTheme } = useTheme('non-ui-docs-theme')
  const { activePalettes } = useThemePalette('non-ui-docs-palettes')
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ThemeSwitcher storageKey="non-ui-docs-theme" paletteStorageKey="non-ui-docs-palettes" />
      <span className="text-xs text-fg-muted">{theme} · {resolvedTheme} · {activePalettes[resolvedTheme]}</span>
    </div>
  )
}
