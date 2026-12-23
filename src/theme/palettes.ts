export const THEME_PALETTES = ['default', 'ocean', 'pine', 'amber'] as const

export type ThemePalette = (typeof THEME_PALETTES)[number]

export const DEFAULT_PALETTE_STORAGE_KEY = 'theme-palettes'

export interface ThemePaletteSelection {
  readonly light: ThemePalette
  readonly dark: ThemePalette
}

type ThemePaletteMode = keyof ThemePaletteSelection

const paletteIds = new Set<string>(THEME_PALETTES)

function createDefaultSelection(): ThemePaletteSelection {
  return { light: 'default', dark: 'default' }
}

function isThemePalette(value: unknown): value is ThemePalette {
  return typeof value === 'string' && paletteIds.has(value)
}

function parseStoredPalettes(raw: string | null): ThemePaletteSelection {
  if (raw === null) return createDefaultSelection()

  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return createDefaultSelection()
    }
    const record = parsed as Record<string, unknown>
    return {
      light: isThemePalette(record.light) ? record.light : 'default',
      dark: isThemePalette(record.dark) ? record.dark : 'default',
    }
  } catch {
    return createDefaultSelection()
  }
}

function readPersistedPalettes(key: string): ThemePaletteSelection | null {
  try {
    return parseStoredPalettes(localStorage.getItem(key))
  } catch {
    return null
  }
}

function readStoredPalettes(key: string): ThemePaletteSelection {
  return readPersistedPalettes(key) ?? createDefaultSelection()
}

function writeStoredPalettes(key: string, palettes: ThemePaletteSelection): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(palettes))
    return true
  } catch {
    // 存储不可用或写入失败时，保留当前页的内存状态。
    return false
  }
}

function applyPalettesToRoot(palettes: ThemePaletteSelection): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.paletteLight = palettes.light
  document.documentElement.dataset.paletteDark = palettes.dark
}

interface PaletteStore {
  state: ThemePaletteSelection
  listeners: Set<() => void>
  pendingModes: Set<ThemePaletteMode>
}

const stores = new Map<string, PaletteStore>()

function getStore(key: string): PaletteStore {
  const existing = stores.get(key)
  if (existing) return existing

  const state = readStoredPalettes(key)
  const store: PaletteStore = { state, listeners: new Set(), pendingModes: new Set() }
  stores.set(key, store)
  return store
}

export function subscribePaletteStore(key: string, listener: () => void): () => void {
  const store = getStore(key)
  store.listeners.add(listener)
  return () => {
    store.listeners.delete(listener)
  }
}

export function getPaletteSnapshot(key: string): ThemePaletteSelection {
  return getStore(key).state
}

export function syncPaletteRoot(key: string): void {
  applyPalettesToRoot(getStore(key).state)
}

export function setThemePalette(
  mode: ThemePaletteMode,
  palette: ThemePalette,
  key = DEFAULT_PALETTE_STORAGE_KEY,
): void {
  const store = getStore(key)
  const persisted = readPersistedPalettes(key)
  const otherMode: ThemePaletteMode = mode === 'light' ? 'dark' : 'light'
  const fallback = persisted ?? store.state
  const otherPalette = store.pendingModes.has(otherMode)
    ? store.state[otherMode]
    : fallback[otherMode]
  const next: ThemePaletteSelection =
    mode === 'light'
      ? { light: palette, dark: otherPalette }
      : { light: otherPalette, dark: palette }
  store.state = next
  applyPalettesToRoot(next)
  if (writeStoredPalettes(key, next)) {
    store.pendingModes.clear()
  } else {
    store.pendingModes.add(mode)
  }
  store.listeners.forEach((listener) => listener())
}

export function applyStoredPalettes(key = DEFAULT_PALETTE_STORAGE_KEY): void {
  const palettes = readStoredPalettes(key)
  applyPalettesToRoot(palettes)
  const store = stores.get(key)
  if (!store) return
  store.state = palettes
  store.pendingModes.clear()
  store.listeners.forEach((listener) => listener())
}
