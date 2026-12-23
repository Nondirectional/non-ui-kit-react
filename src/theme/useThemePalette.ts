import { useCallback, useLayoutEffect, useSyncExternalStore } from 'react'
import {
  DEFAULT_PALETTE_STORAGE_KEY,
  activateThemeCustomPalette,
  getThemePaletteSnapshot,
  saveThemeCustomPalette,
  setThemePalette,
  subscribePaletteStore,
  syncPaletteRoot,
  type ActivateCustomPaletteResult,
  type CustomPaletteColors,
  type SaveCustomPaletteResult,
  type ThemeActivePalettes,
  type ThemeCustomPalettes,
  type ThemePalette,
  type ThemePaletteMode,
  type ThemePaletteSelection,
  type ThemePaletteSnapshot,
} from './palettes'

export interface ThemePaletteApi {
  readonly palettes: ThemePaletteSelection
  readonly activePalettes: ThemeActivePalettes
  readonly customPalettes: ThemeCustomPalettes
  readonly lastWrite: ThemePaletteSnapshot['lastWrite']
  readonly setPalette: (mode: ThemePaletteMode, palette: ThemePalette) => void
  readonly saveCustomPalette: (
    mode: ThemePaletteMode,
    colors: CustomPaletteColors,
  ) => SaveCustomPaletteResult
  readonly activateCustomPalette: (
    mode: ThemePaletteMode,
  ) => ActivateCustomPaletteResult
}

export function useThemePalette(
  key = DEFAULT_PALETTE_STORAGE_KEY,
): ThemePaletteApi {
  const subscribe = useCallback(
    (listener: () => void) => subscribePaletteStore(key, listener),
    [key],
  )
  const getSnapshot = useCallback(
    () => getThemePaletteSnapshot(key),
    [key],
  )
  const snapshot = useSyncExternalStore(subscribe, getSnapshot)

  useLayoutEffect(() => {
    syncPaletteRoot(key)
  }, [key])

  const setPalette = useCallback(
    (mode: ThemePaletteMode, palette: ThemePalette) => {
      setThemePalette(mode, palette, key)
    },
    [key],
  )
  const saveCustomPalette = useCallback(
    (mode: ThemePaletteMode, colors: CustomPaletteColors) =>
      saveThemeCustomPalette(mode, colors, key),
    [key],
  )
  const activateCustomPalette = useCallback(
    (mode: ThemePaletteMode) => activateThemeCustomPalette(mode, key),
    [key],
  )

  return {
    palettes: snapshot.palettes,
    activePalettes: snapshot.activePalettes,
    customPalettes: snapshot.customPalettes,
    lastWrite: snapshot.lastWrite,
    setPalette,
    saveCustomPalette,
    activateCustomPalette,
  }
}
