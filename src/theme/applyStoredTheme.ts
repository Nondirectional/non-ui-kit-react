import {
  DEFAULT_THEME_STORAGE_KEY,
  readStoredThemeSetting,
  resolveThemeSetting,
} from './themeMode'

/**
 * 首屏防白闪（FOUC）：按 localStorage 的主题设置给 `<html>` 挂 `.dark` 类。
 * 零依赖、无 React——消费方应通过独立的早期预加载入口使用
 * `@non/ui/theme/preload`，避免与 React 应用入口合并后延迟首屏恢复。
 *
 * key 与 `useTheme` 的默认 key（'theme'）一致。未配置、非法值或存储不可用时
 * 按 system 跟随系统外观。
 */
export function applyStoredTheme(key = DEFAULT_THEME_STORAGE_KEY): void {
  try {
    const dark = resolveThemeSetting(readStoredThemeSetting(key)) === 'dark'
    document.documentElement.classList.toggle('dark', dark)
  } catch {
    // 文档或 matchMedia 不可用等异常：不阻塞启动
  }
}

export { applyStoredPalettes } from './palettes'
