import { useCallback, useLayoutEffect, useSyncExternalStore } from 'react'
import {
  DEFAULT_PALETTE_STORAGE_KEY,
  getPaletteSnapshot,
  setThemePalette,
  subscribePaletteStore,
  syncPaletteRoot,
  type ThemePalette,
  type ThemePaletteSelection,
} from './palettes'

export function useThemePalette(key = DEFAULT_PALETTE_STORAGE_KEY): {
  palettes: ThemePaletteSelection
  setPalette: (mode: 'light' | 'dark', palette: ThemePalette) => void
} {
  const subscribe = useCallback(
    (listener: () => void) => subscribePaletteStore(key, listener),
    [key],
  )
  const getSnapshot = useCallback(() => getPaletteSnapshot(key), [key])
  const palettes = useSyncExternalStore(subscribe, getSnapshot)
  useLayoutEffect(() => {
    syncPaletteRoot(key)
  }, [key])
  const setPalette = useCallback(
    (mode: 'light' | 'dark', palette: ThemePalette) =>
      setThemePalette(mode, palette, key),
    [key],
  )

  return { palettes, setPalette }
}
