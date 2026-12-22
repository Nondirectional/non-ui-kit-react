import { useState } from 'react'
import { Textarea } from '@non/ui'

const MAX_LENGTH = 80

export default function TextareaExample() {
  const [note, setNote] = useState('请将两杯燕麦拿铁分开装袋，并附上吸管。')
  const [cupLabel, setCupLabel] = useState('少冰 · 半糖')
  const preview = note.trim()
  const cupLabelPreview = cupLabel.trim()

  return (
    <div className="w-full space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label htmlFor="example-order-note" className="text-xs font-medium text-fg-muted">
            配送备注
          </label>
          <span id="example-order-note-count" className="font-mono text-xs text-fg-subtle">
            {note.length}/{MAX_LENGTH}
          </span>
        </div>
        <Textarea
          id="example-order-note"
          value={note}
          rows={4}
          maxLength={MAX_LENGTH}
          placeholder="填写杯型、分装或配送要求"
          aria-describedby="example-order-note-count example-order-note-hint"
          className="min-h-28"
          onChange={(event) => setNote(event.target.value)}
        />
        <p id="example-order-note-hint" className="mt-1.5 text-xs text-fg-muted">
          常规形态，最多 80 字，输入内容会同步到下方预览。
        </p>
      </div>

      <div>
        <label
          htmlFor="example-cup-label"
          className="mb-1.5 block text-xs font-medium text-fg-muted"
        >
          杯贴备注
        </label>
        <Textarea
          dense
          id="example-cup-label"
          value={cupLabel}
          rows={1}
          maxLength={20}
          placeholder="例如：少冰 · 半糖"
          aria-describedby="example-cup-label-hint"
          onChange={(event) => setCupLabel(event.target.value)}
        />
        <p id="example-cup-label-hint" className="mt-1.5 text-xs text-fg-muted">
          紧凑形态，单行起步，适合填写简短杯贴。
        </p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">备注预览</p>
        <dl className="mt-2 space-y-2.5 text-sm">
          <div>
            <dt className="text-xs text-fg-muted">配送备注</dt>
            <dd className="mt-0.5 wrap-anywhere leading-relaxed text-fg">
              {preview || '尚未填写备注'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">杯贴备注</dt>
            <dd className="mt-0.5 wrap-anywhere text-fg">
              {cupLabelPreview || '尚未填写杯贴备注'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
