import type { CSSProperties } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { cn } from '../../cn'
import { IconCheck, IconChevronDown, IconMonitor, IconMoon, IconSun } from '../../icons'
import { THEME_PALETTES, type ThemeActivePalette } from '../../theme/palettes'
import type { CustomPaletteColors, ThemePaletteMode } from '../../theme/customPalette'
import { useTheme, type ThemeSetting } from '../../theme/useTheme'
import { useThemePalette } from '../../theme/useThemePalette'
import { POPOVER_SURFACE_CLASS } from './select-search'

export interface ThemeSwitcherLabels {
  theme?: string
  appearance?: string
  palette?: string
  light?: string
  dark?: string
  system?: string
  default?: string
  ocean?: string
  pine?: string
  amber?: string
  custom?: string
}

export interface ThemeSwitcherProps {
  /** 与 useTheme / 首屏恢复保持一致，默认 theme */
  storageKey?: string
  /** 与 useThemePalette / 首屏恢复保持一致，默认 theme-palettes */
  paletteStorageKey?: string
  labels?: ThemeSwitcherLabels
  /** 紧凑工具栏：仅显示模式图标、色板和箭头 */
  compact?: boolean
  className?: string
}

const MODES = ['light', 'dark', 'system'] as const
const MODE_ICONS = { light: IconSun, dark: IconMoon, system: IconMonitor } as const
const DEFAULT_LABELS: Required<ThemeSwitcherLabels> = {
  theme: '主题', appearance: '外观', palette: '配色',
  light: '浅色', dark: '深色', system: '跟随系统',
  default: '默认紫', ocean: '海蓝', pine: '松绿', amber: '暖橙', custom: '自定义',
}

const ITEM_CLASS = 'flex cursor-pointer select-none items-center gap-2 rounded-sm px-2.5 py-2 text-sm text-fg outline-none data-[highlighted]:bg-surface-hover data-[highlighted]:outline-2 data-[highlighted]:-outline-offset-2 data-[highlighted]:outline-[var(--focus,transparent)] data-[state=checked]:font-medium'
const LABEL_CLASS = 'px-2.5 py-1.5 text-xs font-medium text-fg-muted'

function PaletteSwatch({ palette, mode, custom }: {
  palette: ThemeActivePalette
  mode: ThemePaletteMode
  custom?: CustomPaletteColors
}) {
  const style = palette === 'custom' && custom ? {
    '--bg': custom.background,
    '--surface': custom.surface,
    '--accent': custom.accent,
  } as CSSProperties : undefined
  return (
    <span aria-hidden="true" data-theme-preview={palette} data-preview-mode={mode} style={style}
      className="inline-flex h-4 w-10 shrink-0 overflow-hidden rounded-sm border border-border-strong">
      <span className="flex-1 bg-bg" />
      <span className="flex-1 bg-surface" />
      <span className="flex-1 bg-accent" />
    </span>
  )
}

/** 单入口选择外观与当前模式配色；沿用现有独立 light/dark 存储，不引入 Provider。 */
export function ThemeSwitcher({ storageKey, paletteStorageKey, labels, compact = false, className }: ThemeSwitcherProps) {
  const { theme, resolvedTheme, setTheme } = useTheme(storageKey)
  const { activePalettes, customPalettes, setPalette, activateCustomPalette } = useThemePalette(paletteStorageKey)
  const text = { ...DEFAULT_LABELS, ...labels }
  const palette = activePalettes[resolvedTheme]
  const custom = customPalettes[resolvedTheme]
  const ModeIcon = MODE_ICONS[theme]
  const label = `${text.theme}：${text[theme]} · ${text[palette]}`
  const paletteGroupLabel = `${text[resolvedTheme]}${text.palette}`

  function changeMode(value: string) {
    if (MODES.includes(value as ThemeSetting)) setTheme(value as ThemeSetting)
  }

  function changePalette(value: string) {
    if (value === 'custom') {
      activateCustomPalette(resolvedTheme)
      return
    }
    const next = THEME_PALETTES.find((candidate) => candidate === value)
    if (next) setPalette(resolvedTheme, next)
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" aria-label={label} title={label} className={cn(
          'inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2 py-1.5 text-xs font-medium text-fg transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
          className,
        )}>
          <ModeIcon size={16} className="shrink-0 text-fg-muted" />
          <PaletteSwatch palette={palette} mode={resolvedTheme} custom={custom} />
          {!compact && <span className="whitespace-nowrap">{text[palette]}</span>}
          <IconChevronDown size={14} className="shrink-0 text-fg-muted" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={8}
          className={cn(POPOVER_SURFACE_CLASS, 'w-56 max-w-[calc(100vw-1rem)] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto p-1')}>
          <DropdownMenu.Label className={LABEL_CLASS}>{text.appearance}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup aria-label={text.appearance} value={theme} onValueChange={changeMode}>
            {MODES.map((mode) => {
              const Icon = MODE_ICONS[mode]
              return (
                <DropdownMenu.RadioItem key={mode} value={mode} textValue={text[mode]} className={ITEM_CLASS}>
                  <Icon size={16} className="shrink-0 text-fg-muted" />
                  <span className="flex-1">{text[mode]}</span>
                  <DropdownMenu.ItemIndicator className="text-accent"><IconCheck size={16} /></DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              )
            })}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-1 border-t border-border" />
          <DropdownMenu.Label className={LABEL_CLASS}>{paletteGroupLabel}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup aria-label={paletteGroupLabel} value={palette} onValueChange={changePalette}>
            {THEME_PALETTES.map((id) => (
              <DropdownMenu.RadioItem key={id} value={id} textValue={text[id]} className={ITEM_CLASS}>
                <PaletteSwatch palette={id} mode={resolvedTheme} />
                <span className="flex-1">{text[id]}</span>
                <DropdownMenu.ItemIndicator className="text-accent"><IconCheck size={16} /></DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
            {custom && (
              <DropdownMenu.RadioItem value="custom" textValue={text.custom} className={ITEM_CLASS}>
                <PaletteSwatch palette="custom" mode={resolvedTheme} custom={custom} />
                <span className="flex-1">{text.custom}</span>
                <DropdownMenu.ItemIndicator className="text-accent"><IconCheck size={16} /></DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            )}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
