import { useEffect, useRef, useState } from 'react'
import {
  IconButton,
  IconSliders,
  IconX,
  ThemeSwitcher,
  useTheme,
  useThemePalette,
} from '@non/ui'
import { CustomPaletteDialog } from './CustomPaletteDialog'

const MODE_STORAGE_KEY = 'non-ui-docs-theme'
const PALETTE_STORAGE_KEY = 'non-ui-docs-palettes'

type ResolvedTheme = 'light' | 'dark'

const STORAGE_WARNING = '配色已应用，但浏览器存储不可用，本次更改仅在当前页面生效。'

export function ThemePaletteSelect() {
  const { resolvedTheme } = useTheme(MODE_STORAGE_KEY)
  const { lastWrite } = useThemePalette(PALETTE_STORAGE_KEY)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogSession, setDialogSession] = useState(0)
  const [dialogMode, setDialogMode] = useState<ResolvedTheme>(resolvedTheme)
  const [notice, setNotice] = useState<string | null>(null)
  const editorTriggerRef = useRef<HTMLButtonElement>(null)
  const hasOpenedDialogRef = useRef(false)

  useEffect(() => {
    if (dialogOpen) {
      hasOpenedDialogRef.current = true
      return
    }
    if (!hasOpenedDialogRef.current) return
    hasOpenedDialogRef.current = false
    const frame = requestAnimationFrame(() => editorTriggerRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [dialogOpen])

  useEffect(() => {
    if (!lastWrite) return
    setNotice(lastWrite.persisted ? null : STORAGE_WARNING)
  }, [lastWrite])

  function openEditor() {
    setDialogMode(resolvedTheme)
    setDialogSession((session) => session + 1)
    setDialogOpen(true)
  }

  return (
    <div className="docs-palette-controls">
      <ThemeSwitcher storageKey={MODE_STORAGE_KEY} paletteStorageKey={PALETTE_STORAGE_KEY} compact />
      <IconButton
        ref={editorTriggerRef}
        aria-label="编辑自定义配色"
        title="编辑自定义配色"
        variant="ghost"
        onClick={openEditor}
      >
        <IconSliders size={16} />
      </IconButton>
      {!dialogOpen && notice && (
        <div className="docs-palette-notice" role="status" aria-live="polite">
          <span>{notice}</span>
          <IconButton
            aria-label="关闭配色提示"
            size="sm"
            variant="ghost"
            onClick={() => setNotice(null)}
          >
            <IconX size={14} />
          </IconButton>
        </div>
      )}
      <CustomPaletteDialog
        key={dialogSession}
        open={dialogOpen}
        initialMode={dialogMode}
        storageKey={PALETTE_STORAGE_KEY}
        onOpenChange={setDialogOpen}
      />
    </div>
  )
}
