import { ThemeToggle, useTheme } from '@non/ui'

const THEME_LABELS = {
  light: '浅色',
  dark: '深色',
  system: '跟随系统',
} as const

export default function ThemeToggleExample() {
  const { theme, resolvedTheme } = useTheme('non-ui-docs-theme')

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg p-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-fg">界面主题</p>
        <p className="mt-0.5 text-xs text-fg-muted" role="status" aria-live="polite">
          {THEME_LABELS[theme]} · 当前显示{resolvedTheme === 'dark' ? '深色' : '浅色'}
        </p>
      </div>
      <ThemeToggle storageKey="non-ui-docs-theme" />
    </div>
  )
}
