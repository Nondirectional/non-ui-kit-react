import { useState } from 'react'
import { FileUpload, Select, SelectItem, Switch } from '@non/ui'
import type { FileUploadRejection } from '@non/ui'

const ACCEPT_OPTIONS = [
  { value: 'image/*, .pdf', label: '图片或 PDF' },
  { value: 'image/png', label: '仅 PNG' },
  { value: 'all', label: '不限制类型' },
]

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  return `${Number((bytes / 1024).toFixed(1))} KB`
}

export default function FileUploadExample() {
  const [files, setFiles] = useState<File[]>([])
  const [accept, setAccept] = useState('image/*, .pdf')
  const [multiple, setMultiple] = useState(true)
  const [disabled, setDisabled] = useState(false)
  const [blockExe, setBlockExe] = useState(false)
  const [dropInfo, setDropInfo] = useState('尚未选择文件')

  const handleDrop = (accepted: File[], rejections: FileUploadRejection[]) => {
    const rejected = rejections.length
    setDropInfo(
      `本次接受 ${accepted.length} 个${rejected ? `，拒绝 ${rejected} 个` : ''}（由调用方处理 File[]）`,
    )
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-44 flex-1">
          <label htmlFor="example-upload-accept" className="mb-1.5 block text-xs font-medium text-fg-muted">
            允许类型
          </label>
          <Select id="example-upload-accept" value={accept} onValueChange={setAccept} disabled={disabled}>
            {ACCEPT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-4">
          <label className="flex items-center gap-2 text-xs text-fg-muted">
            <Switch checked={multiple} onCheckedChange={setMultiple} disabled={disabled} />
            多文件
          </label>
          <label className="flex items-center gap-2 text-xs text-fg-muted">
            <Switch checked={blockExe} onCheckedChange={setBlockExe} disabled={disabled} />
            禁止 .exe
          </label>
          <label className="flex items-center gap-2 text-xs text-fg-muted">
            <Switch checked={disabled} onCheckedChange={setDisabled} />
            禁用
          </label>
        </div>
      </div>

      <FileUpload
        value={files}
        onChange={setFiles}
        onDrop={handleDrop}
        accept={accept === 'all' ? undefined : accept}
        maxSize={2 * 1024 * 1024}
        maxFiles={multiple ? 3 : undefined}
        multiple={multiple}
        disabled={disabled}
        validator={
          blockExe
            ? (file) => (file.name.toLowerCase().endsWith('.exe') ? '示例禁止上传 .exe 文件' : null)
            : undefined
        }
      />

      <div className="rounded-md border border-border bg-bg p-3">
        <p className="text-xs font-medium text-fg-muted">调用方持有的 File[]</p>
        <p className="mt-1 text-xs text-fg-subtle" role="status" aria-live="polite">
          {dropInfo}
        </p>
        <ul className="mt-2 space-y-1">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="flex min-w-0 items-center justify-between gap-2 text-xs text-fg"
            >
              <span className="truncate">{file.name}</span>
              <span className="shrink-0 text-fg-subtle">
                {file.type || '未知类型'} · {formatSize(file.size)}
              </span>
            </li>
          ))}
          {files.length === 0 && <li className="text-xs text-fg-subtle">列表为空</li>}
        </ul>
      </div>
    </div>
  )
}
