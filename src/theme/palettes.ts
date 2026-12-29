import {
  resolveCustomPalette,
  type CustomPaletteColors,
  type ThemePaletteMode,
} from './customPalette'

export type { CustomPaletteColors, ThemePaletteMode } from './customPalette'

export const THEME_PALETTES = ['default', 'ocean', 'pine', 'amber'] as const

export type ThemePalette = (typeof THEME_PALETTES)[number]
export type ThemeActivePalette = ThemePalette | 'custom'

/**
 * 预设色点展示用的主色数据值：与 src/tokens.css 中对应明暗预设的 --accent 完全一致
 * （default 取基础 :root / .dark 的 --accent）。供配色选择器以内联 backgroundColor 绘制色点，
 * 不作为 Tailwind 颜色类；与 tokens.css 的一致性由 ThemePaletteSelect.test.tsx 原文解析测试锁定。
 * 内部模块常量，不从根入口 barrel 导出。
 */
export const THEME_PALETTE_SWATCH_ACCENTS: Readonly<
  Record<ThemePalette, Readonly<Record<'light' | 'dark', string>>>
> = {
  default: { light: '#863bff', dark: '#a06fff' },
  ocean: { light: '#0f5cad', dark: '#5cb8ff' },
  pine: { light: '#0e6b52', dark: '#5fd7a3' },
  amber: { light: '#ad4408', dark: '#ffb55c' },
}

export const DEFAULT_PALETTE_STORAGE_KEY = 'theme-palettes'

export interface ThemePaletteSelection {
  readonly light: ThemePalette
  readonly dark: ThemePalette
}

export interface ThemeActivePalettes {
  readonly light: ThemeActivePalette
  readonly dark: ThemeActivePalette
}

export interface ThemeCustomPalettes {
  readonly light: CustomPaletteColors | undefined
  readonly dark: CustomPaletteColors | undefined
}

export interface ThemePaletteSnapshot {
  readonly palettes: ThemePaletteSelection
  readonly activePalettes: ThemeActivePalettes
  readonly customPalettes: ThemeCustomPalettes
  readonly lastWrite: { readonly persisted: boolean } | undefined
}

export interface CustomPaletteIssue {
  readonly fields: readonly (keyof CustomPaletteColors)[]
  readonly message: string
}

export type SaveCustomPaletteResult =
  | { ok: true; persisted: boolean; colors: CustomPaletteColors }
  | { ok: false; issues: CustomPaletteIssue[] }

export type ActivateCustomPaletteResult =
  | { ok: true; persisted: boolean }
  | { ok: false }

const MODES = ['light', 'dark'] as const satisfies readonly ThemePaletteMode[]
const paletteIds = new Set<string>(THEME_PALETTES)
const CUSTOM_PROPERTY_PREFIXES: Readonly<Record<ThemePaletteMode, string>> = {
  light: '--custom-light-',
  dark: '--custom-dark-',
}
const OWNED_CUSTOM_TOKEN_NAMES = [
  '--bg',
  '--sidebar',
  '--surface',
  '--surface-hover',
  '--border',
  '--border-strong',
  '--fg',
  '--fg-muted',
  '--fg-subtle',
  '--accent',
  '--accent-fg',
  '--accent-soft',
  '--focus',
] as const
const ownedCustomTokenNames = new Set<string>(OWNED_CUSTOM_TOKEN_NAMES)

type CustomPaletteTokens = Extract<
  ReturnType<typeof resolveCustomPalette>,
  { ok: true }
>['tokens']

interface StoredCustomPalette {
  active: boolean
  colors: CustomPaletteColors
}

interface StoredThemePalettes {
  light: ThemePalette
  dark: ThemePalette
  custom?: Partial<Record<ThemePaletteMode, StoredCustomPalette>>
}

interface ResolvedCustomPalette {
  readonly active: boolean
  readonly colors: CustomPaletteColors
  readonly tokens: CustomPaletteTokens
}

interface ModePreference {
  readonly palette: ThemePalette
  readonly custom: ResolvedCustomPalette | undefined
}

type PaletteState = Readonly<Record<ThemePaletteMode, ModePreference>>

interface PaletteStore {
  state: PaletteState
  snapshot: ThemePaletteSnapshot
  listeners: Set<() => void>
  pendingModes: Set<ThemePaletteMode>
}

interface PreparedModeUpdate {
  readonly store: PaletteStore
  readonly base: PaletteState
  readonly current: ModePreference
}

const stores = new Map<string, PaletteStore>()

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function createDefaultModePreference(): ModePreference {
  return { palette: 'default', custom: undefined }
}

function createDefaultState(): PaletteState {
  return {
    light: createDefaultModePreference(),
    dark: createDefaultModePreference(),
  }
}

function isThemePalette(value: unknown): value is ThemePalette {
  return typeof value === 'string' && paletteIds.has(value)
}

function parseCustomPalette(
  mode: ThemePaletteMode,
  value: unknown,
): ResolvedCustomPalette | undefined {
  if (!isRecord(value)) return undefined

  const active = value.active
  if (typeof active !== 'boolean' || !isRecord(value.colors)) return undefined

  const { accent, background, surface } = value.colors
  if (
    typeof accent !== 'string' ||
    typeof background !== 'string' ||
    typeof surface !== 'string'
  ) {
    return undefined
  }

  const resolved = resolveCustomPalette(mode, { accent, background, surface })
  if (!resolved.ok) return undefined

  return {
    active,
    colors: resolved.colors,
    tokens: resolved.tokens,
  }
}

function parseStoredState(raw: string | null): PaletteState {
  if (raw === null) return createDefaultState()

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return createDefaultState()
  }

  if (!isRecord(parsed)) return createDefaultState()

  const custom = isRecord(parsed.custom) ? parsed.custom : {}
  return {
    light: {
      palette: isThemePalette(parsed.light) ? parsed.light : 'default',
      custom: parseCustomPalette('light', custom.light),
    },
    dark: {
      palette: isThemePalette(parsed.dark) ? parsed.dark : 'default',
      custom: parseCustomPalette('dark', custom.dark),
    },
  }
}

function serializeCustomPalette(
  entry: ResolvedCustomPalette,
): StoredCustomPalette {
  return {
    active: entry.active,
    colors: {
      accent: entry.colors.accent,
      background: entry.colors.background,
      surface: entry.colors.surface,
    },
  }
}

function serializeState(state: PaletteState): StoredThemePalettes {
  const custom: Partial<Record<ThemePaletteMode, StoredCustomPalette>> = {}
  if (state.light.custom) custom.light = serializeCustomPalette(state.light.custom)
  if (state.dark.custom) custom.dark = serializeCustomPalette(state.dark.custom)

  const stored: StoredThemePalettes = {
    light: state.light.palette,
    dark: state.dark.palette,
  }
  if (custom.light || custom.dark) stored.custom = custom
  return stored
}

function readPersistedState(key: string): PaletteState | null {
  try {
    return parseStoredState(localStorage.getItem(key))
  } catch {
    return null
  }
}

function readStoredState(key: string): PaletteState {
  return readPersistedState(key) ?? createDefaultState()
}

function writeStoredState(key: string, state: PaletteState): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(serializeState(state)))
    return true
  } catch {
    // 存储不可用或写入失败时，保留当前页的内存状态。
    return false
  }
}

function createSnapshot(
  state: PaletteState,
  lastWrite?: { readonly persisted: boolean },
): ThemePaletteSnapshot {
  return {
    palettes: {
      light: state.light.palette,
      dark: state.dark.palette,
    },
    activePalettes: {
      light: state.light.custom?.active ? 'custom' : state.light.palette,
      dark: state.dark.custom?.active ? 'custom' : state.dark.palette,
    },
    customPalettes: {
      light: state.light.custom?.colors,
      dark: state.dark.custom?.colors,
    },
    lastWrite,
  }
}

function getBackingPropertyName(
  mode: ThemePaletteMode,
  tokenName: string,
): string {
  return `${CUSTOM_PROPERTY_PREFIXES[mode]}${tokenName.slice(2)}`
}

function applyStateToRoot(state: PaletteState): void {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  const desiredProperties = new Map<string, string>()

  for (const mode of MODES) {
    const custom = state[mode].custom
    if (!custom?.active) continue

    for (const [tokenName, value] of Object.entries(custom.tokens)) {
      if (typeof value !== 'string' || !ownedCustomTokenNames.has(tokenName)) {
        continue
      }
      desiredProperties.set(getBackingPropertyName(mode, tokenName), value)
    }
  }

  for (const [name, value] of desiredProperties) {
    root.style.setProperty(name, value)
  }

  root.dataset.paletteLight = state.light.custom?.active
    ? 'custom'
    : state.light.palette
  root.dataset.paletteDark = state.dark.custom?.active
    ? 'custom'
    : state.dark.palette

  for (const mode of MODES) {
    for (const tokenName of OWNED_CUSTOM_TOKEN_NAMES) {
      const backingName = getBackingPropertyName(mode, tokenName)
      if (!desiredProperties.has(backingName)) {
        root.style.removeProperty(backingName)
      }
    }
  }
}

function getStore(key: string): PaletteStore {
  const existing = stores.get(key)
  if (existing) return existing

  const state = readStoredState(key)
  const store: PaletteStore = {
    state,
    snapshot: createSnapshot(state),
    listeners: new Set(),
    pendingModes: new Set(),
  }
  stores.set(key, store)
  return store
}

function mergePersistedState(
  store: PaletteStore,
  persisted: PaletteState | null,
): PaletteState {
  const latest = persisted ?? store.state
  return {
    light: store.pendingModes.has('light') ? store.state.light : latest.light,
    dark: store.pendingModes.has('dark') ? store.state.dark : latest.dark,
  }
}

function prepareModeUpdate(
  key: string,
  mode: ThemePaletteMode,
): PreparedModeUpdate {
  const store = getStore(key)
  const base = mergePersistedState(store, readPersistedState(key))
  return {
    store,
    base,
    current: base[mode],
  }
}

function commitModeUpdate(
  key: string,
  prepared: PreparedModeUpdate,
  mode: ThemePaletteMode,
  nextPreference: ModePreference,
): boolean {
  const next: PaletteState = {
    ...prepared.base,
    [mode]: nextPreference,
  }
  const { store } = prepared

  store.state = next
  applyStateToRoot(next)

  const persisted = writeStoredState(key, next)
  if (persisted) {
    store.pendingModes.clear()
  } else {
    store.pendingModes.add(mode)
  }
  store.snapshot = createSnapshot(next, { persisted })
  store.listeners.forEach((listener) => listener())
  return persisted
}

export function subscribePaletteStore(
  key: string,
  listener: () => void,
): () => void {
  const store = getStore(key)
  store.listeners.add(listener)
  return () => {
    store.listeners.delete(listener)
  }
}

export function getThemePaletteSnapshot(key: string): ThemePaletteSnapshot {
  return getStore(key).snapshot
}

export function syncPaletteRoot(key: string): void {
  applyStateToRoot(getStore(key).state)
}

export function setThemePalette(
  mode: ThemePaletteMode,
  palette: ThemePalette,
  key = DEFAULT_PALETTE_STORAGE_KEY,
): void {
  const prepared = prepareModeUpdate(key, mode)
  commitModeUpdate(key, prepared, mode, {
    palette,
    custom: prepared.current.custom
      ? { ...prepared.current.custom, active: false }
      : undefined,
  })
}

export function saveThemeCustomPalette(
  mode: ThemePaletteMode,
  colors: CustomPaletteColors,
  key = DEFAULT_PALETTE_STORAGE_KEY,
): SaveCustomPaletteResult {
  const resolved = resolveCustomPalette(mode, colors)
  if (!resolved.ok) {
    return { ok: false, issues: [...resolved.issues] }
  }

  const prepared = prepareModeUpdate(key, mode)
  const persisted = commitModeUpdate(key, prepared, mode, {
    palette: prepared.current.palette,
    custom: {
      active: true,
      colors: resolved.colors,
      tokens: resolved.tokens,
    },
  })

  return { ok: true, persisted, colors: resolved.colors }
}

export function activateThemeCustomPalette(
  mode: ThemePaletteMode,
  key = DEFAULT_PALETTE_STORAGE_KEY,
): ActivateCustomPaletteResult {
  const prepared = prepareModeUpdate(key, mode)
  if (!prepared.current.custom) return { ok: false }

  const persisted = commitModeUpdate(key, prepared, mode, {
    palette: prepared.current.palette,
    custom: { ...prepared.current.custom, active: true },
  })
  return { ok: true, persisted }
}

export function applyStoredPalettes(key = DEFAULT_PALETTE_STORAGE_KEY): void {
  const state = readStoredState(key)
  applyStateToRoot(state)

  const store = stores.get(key)
  if (!store) return
  store.state = state
  store.snapshot = createSnapshot(state)
  store.pendingModes.clear()
  store.listeners.forEach((listener) => listener())
}
