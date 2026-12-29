import { Button, ThemePaletteSelect, useThemePalette } from '@non/ui'

// 与页头共用同一组存储键：同 key 的 useTheme / useThemePalette 实例共享模块级 store，
// 在示例里切换或保存配色时页头下拉实时同步，<html> 根属性也不会被不同 key 互相覆盖。
const THEME_STORAGE_KEY = 'non-ui-docs-theme'
const PALETTE_STORAGE_KEY = 'non-ui-docs-palettes'

export default function ThemePaletteSelectExample() {
  const { setPalette } = useThemePalette(PALETTE_STORAGE_KEY)

  function resetToDefault() {
    setPalette('light', 'default')
    setPalette('dark', 'default')
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="rounded-md border border-border bg-surface p-4">
        <p className="text-sm font-medium text-fg">预设配色与自定义编辑一体入口</p>
        <p className="mt-1 text-xs leading-5 text-fg-muted">
          示例与页头共享存储（non-ui-docs-palettes）：此处切换预设或保存自定义配色会同步改变页头与整个文档站外观，
          浅色与深色各自记忆所选的预设。点击「还原为默认配色」可同时把两组预设切回默认紫。
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ThemePaletteSelect
            themeStorageKey={THEME_STORAGE_KEY}
            paletteStorageKey={PALETTE_STORAGE_KEY}
            className="w-full max-w-sm"
          />
          <Button type="button" variant="ghost" size="sm" onClick={resetToDefault}>
            还原为默认配色
          </Button>
        </div>
      </div>
    </div>
  )
}
