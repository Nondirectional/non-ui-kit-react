import { useState } from 'react'
import { Button, CustomPaletteDialog, useThemePalette } from '@non/ui'

// 与文档站页头共用同一存储键：避免两个不同 key 的 useThemePalette 争抢 <html> 根配色，
// 同时演示共享 key 的实例如何通过内部 store 实时同步。消费方在自己的应用里传自己的键即可。
const PALETTE_STORAGE_KEY = 'non-ui-docs-palettes'

export default function CustomPaletteDialogExample() {
  const [open, setOpen] = useState(false)
  const [initialMode, setInitialMode] = useState<'light' | 'dark'>('light')
  const { customPalettes, lastWrite } = useThemePalette(PALETTE_STORAGE_KEY)

  function openEditor(mode: 'light' | 'dark') {
    setInitialMode(mode)
    setOpen(true)
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="rounded-md border border-border bg-surface p-4">
        <p className="text-sm font-medium text-fg">与页头共享存储的自定义配色编辑</p>
        <p className="mt-1 text-xs leading-5 text-fg-muted">
          本示例与页头共用配色存储键（non-ui-docs-palettes），保存自定义配色会实时应用到整个文档站与页头下拉；
          点「取消」、Esc 或遮罩关闭则丢弃未保存草稿。重新打开会自动恢复最后一次已保存的颜色，无需外部 key。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => openEditor('light')}>
            编辑浅色自定义配色
          </Button>
          <Button type="button" variant="secondary" onClick={() => openEditor('dark')}>
            编辑深色自定义配色
          </Button>
        </div>
      </div>

      <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
        {(['light', 'dark'] as const).map((mode) => {
          const colors = customPalettes[mode]
          return (
            <div key={mode} className="min-w-0 rounded-md border border-border bg-surface p-4">
              <p className="text-xs font-medium text-fg-muted">
                {mode === 'light' ? '浅色组' : '深色组'}已保存自定义
              </p>
              {colors ? (
                <dl className="mt-2 space-y-1 text-xs text-fg">
                  {(
                    [
                      ['accent', '主色'],
                      ['background', '页面背景'],
                      ['surface', '卡片背景'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field} className="flex items-center gap-2">
                      <dt className="w-14 shrink-0 text-fg-muted">{label}</dt>
                      <span
                        aria-hidden="true"
                        className="size-3 shrink-0 rounded-full border border-border-strong"
                        style={{ backgroundColor: colors[field] }}
                      />
                      <dd className="font-mono text-xs">{colors[field]}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-2 text-xs text-fg-subtle">尚未保存过自定义配色（使用内置预设）</p>
              )}
            </div>
          )
        })}
      </div>

      <p className="text-xs text-fg-muted" role="status">
        最近写入状态：
        {!lastWrite
          ? '尚未在本次会话写入'
          : lastWrite.persisted
            ? '已持久化到浏览器存储'
            : '浏览器存储不可写，仅当前页内存生效'}
      </p>

      <CustomPaletteDialog
        open={open}
        onOpenChange={setOpen}
        initialMode={initialMode}
        storageKey={PALETTE_STORAGE_KEY}
      />
    </div>
  )
}
