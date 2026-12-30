import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent as ReactDragEvent } from 'react'
import { cn } from '../../cn'
import { IconPlus, IconX } from '../../icons'
import { Button } from './Button'
import { IconButton } from './IconButton'

/** 内置拒绝原因错误码；自定义 validator 的文案使用 'custom'。 */
export type FileUploadErrorCode =
  | 'file-invalid-type'
  | 'file-too-large'
  | 'too-many-files'
  | 'custom'

export interface FileUploadError {
  code: FileUploadErrorCode
  /** 已应用 getErrorMessage / validator 后的可读文案 */
  message: string
}

export interface FileUploadRejection {
  file: File
  errors: FileUploadError[]
}

export interface FileUploadLabels {
  /** 触发按钮文案，默认「选择文件」 */
  trigger: string
  /** 拖拽悬停时的文案，默认「松开即可添加文件」 */
  dragActive: string
  /** 提示文案，默认「或将文件拖到此处」 */
  hint: string
  /** 列表为空时的占位文案，默认「尚未选择文件」 */
  empty: string
  /** 拒绝列表标题，默认「未通过校验的文件」 */
  rejectTitle: string
  /** 移除按钮的无障碍名称，默认 `移除 ${name}` */
  remove: (name: string) => string
  /** 超过 maxSize 时的默认原因，默认 `文件大小不能超过 ${limit}` */
  maxSize: (limit: string) => string
  /** 超过 maxFiles 时的默认原因，默认 `最多选择 ${max} 个文件` */
  maxFiles: (max: number) => string
  /** 类型不匹配时的默认原因，默认 `文件类型须为 ${accept}` */
  invalidType: (accept: string) => string
}

const DEFAULT_LABELS: FileUploadLabels = {
  trigger: '选择文件',
  dragActive: '松开即可添加文件',
  hint: '或将文件拖到此处',
  empty: '尚未选择文件',
  rejectTitle: '未通过校验的文件',
  remove: (name) => `移除 ${name}`,
  maxSize: (limit) => `文件大小不能超过 ${limit}`,
  maxFiles: (max) => `最多选择 ${max} 个文件`,
  invalidType: (accept) => `文件类型须为 ${accept}`,
}

export interface FileUploadProps {
  /** 受控已选文件列表；传入即由调用方持有状态 */
  value?: File[]
  /** 非受控初始值；与 value 同时传入时以 value 为准 */
  defaultValue?: File[]
  /** 已选列表变化（新增接受、移除单个）时调用，参数为变更后的完整列表 */
  onChange?: (files: File[]) => void
  /** 每次选择/拖放完成时调用（无论是否有拒绝），语义对齐 react-dropzone 的 onDrop */
  onDrop?: (acceptedFiles: File[], fileRejections: FileUploadRejection[]) => void
  /** HTML accept 字符串：'image/png,.pdf'、'image/*' 等；同时写入隐藏 input 的 accept */
  accept?: string
  /** 单文件最大字节数，超过则拒绝 */
  maxSize?: number
  /** 最多保留的文件总数；仅 multiple=true 时有意义，超出部分拒绝 */
  maxFiles?: number
  /** 默认 true；false 时只接受本次首个通过校验的文件，并替换已有列表 */
  multiple?: boolean
  /** 整体禁用：按钮、input、拖拽均不响应 */
  disabled?: boolean
  /** 自定义同步校验：返回错误文案表示拒绝，null/undefined 表示通过 */
  validator?: (file: File) => string | null | undefined
  /** 覆盖内置错误码文案；返回空值保留默认 */
  getErrorMessage?: (error: FileUploadError, file: File) => string | null | undefined
  /** 文案覆盖，默认简体中文 */
  labels?: Partial<FileUploadLabels>
  /** 仅追加布局类（无 tailwind-merge，禁传颜色/变体类） */
  className?: string
}

type DragState = 'idle' | 'active' | 'reject'

/** 拖拽态完整类串查表（互斥，一次只取一条） */
const DROPZONE_STATE_CLASSES: Record<DragState, string> = {
  idle: 'border-border-strong bg-bg',
  active: 'border-accent bg-accent-soft',
  reject: 'border-danger bg-danger-soft',
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

function formatSize(bytes: number): string {
  let value = Number.isFinite(bytes) && bytes > 0 ? bytes : 0
  let unit = 0
  while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024
    unit += 1
  }
  return unit === 0 ? `${Math.round(value)} B` : `${Number(value.toFixed(1))} ${SIZE_UNITS[unit]}`
}

/** 拆分 accept 字符串为小写 token（MIME / image\/* / .ext / *\/*） */
function parseAccept(accept?: string): string[] {
  if (!accept) return []
  return accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
}

function matchesAccept(file: Pick<File, 'name' | 'type'>, tokens: string[]): boolean {
  if (tokens.length === 0) return true
  const mime = file.type.toLowerCase()
  return tokens.some((token) => {
    if (token === '*/*') return true
    if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token)
    if (token.endsWith('/*')) return Boolean(mime) && mime.startsWith(token.slice(0, -1))
    return Boolean(mime) && mime === token
  })
}

function sameFileList(a: File[], b: File[]): boolean {
  return a.length === b.length && a.every((file, index) => file === b[index])
}

function getTransferItems(dt: DataTransfer | null | undefined): DataTransferItem[] {
  if (!dt?.items) return []
  return Array.from(dt.items)
}

function hasDragFiles(dt: DataTransfer | null | undefined): boolean {
  if (!dt) return false
  if (dt.types && Array.from(dt.types).includes('Files')) return true
  if (dt.files && dt.files.length > 0) return true
  return getTransferItems(dt).some((item) => item.kind === 'file')
}

function getFilesFromTransfer(dt: DataTransfer | null | undefined): File[] {
  if (!dt) return []
  if (dt.files && dt.files.length > 0) return Array.from(dt.files)
  return getTransferItems(dt)
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile())
    .filter((file): file is File => Boolean(file))
}

/**
 * 拖拽期可判定的拒绝：文件数量或已知 MIME 明确不匹配。
 * 标准浏览器 DataTransferItem 不带 name/size，因此大小与自定义校验只能等 drop 后再判定。
 */
function dragLooksRejected(
  dt: DataTransfer | null | undefined,
  acceptTokens: string[],
  multiple: boolean,
  maxFiles: number | undefined,
  currentCount: number,
): boolean {
  const items = getTransferItems(dt).filter((item) => item.kind === 'file')
  if (!multiple && items.length > 1) return true
  if (multiple && maxFiles !== undefined && currentCount + items.length > maxFiles) return true
  // 仅含 MIME token 时才在拖拽期判 MIME；含扩展名 token 时拖拽项无文件名，
  // 贸然按 MIME 判拒绝会把 drop 时可由后缀放过的文件误标为 reject。
  const mimeTokens = acceptTokens.filter((token) => token.includes('/'))
  if (mimeTokens.length === 0 || mimeTokens.length !== acceptTokens.length) return false
  return items.some((item) => {
    if (!item.type) return false
    return !matchesAccept({ name: '', type: item.type }, mimeTokens)
  })
}

/*
 * 多实例共用一份 document 级 dragover/drop 阻止默认行为，避免文件掉到区域外时
 * 浏览器直接导航打开文件。只拦截确认为文件的拖放，不干扰文字/URL/DOM 拖放；
 * 尊重其他组件已经调用的 preventDefault，且仅在有实例挂载时监听。
 */
let mountedCount = 0
let detachGlobal: (() => void) | null = null

function preventWindowFileDrop(event: globalThis.DragEvent) {
  if (!event.defaultPrevented && hasDragFiles(event.dataTransfer)) event.preventDefault()
}

/**
 * 文件选择/拖拽 UI 组件（参考 react-dropzone 的交互与拒绝校验，不负责上传传输）。
 * 上传由调用方通过 File[] 与 onChange/onDrop 自行处理，本组件不发起任何网络请求。
 */
export function FileUpload({
  value,
  defaultValue,
  onChange,
  onDrop,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  disabled = false,
  validator,
  getErrorMessage,
  labels,
  className,
}: FileUploadProps) {
  const isControlled = value !== undefined
  const [internalFiles, setInternalFiles] = useState<File[]>(() => defaultValue ?? [])
  const [rejections, setRejections] = useState<FileUploadRejection[]>([])
  const [dragState, setDragState] = useState<DragState>('idle')
  const dragDepth = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const currentFiles = isControlled ? value : internalFiles
  const L = { ...DEFAULT_LABELS, ...labels }
  const acceptTokens = parseAccept(accept)

  useEffect(() => {
    mountedCount += 1
    if (!detachGlobal) {
      document.addEventListener('dragover', preventWindowFileDrop)
      document.addEventListener('drop', preventWindowFileDrop)
      detachGlobal = () => {
        document.removeEventListener('dragover', preventWindowFileDrop)
        document.removeEventListener('drop', preventWindowFileDrop)
        detachGlobal = null
      }
    }
    return () => {
      mountedCount -= 1
      if (mountedCount === 0) detachGlobal?.()
    }
  }, [])

  function localizeError(code: FileUploadErrorCode, message: string, file: File): FileUploadError {
    const base: FileUploadError = { code, message }
    const custom = getErrorMessage?.(base, file)
    return custom ? { code, message: custom } : base
  }

  /** 单次选择/拖放：逐文件校验 → 按数量上限筛选 → 统一发 onDrop / onChange */
  function handleFiles(incoming: File[]) {
    if (disabled || incoming.length === 0) return

    const accepted: File[] = []
    const nextRejections: FileUploadRejection[] = []
    const nextFiles = [...currentFiles]

    for (const file of incoming) {
      const errors: FileUploadError[] = []
      if (!matchesAccept(file, acceptTokens)) {
        errors.push(localizeError('file-invalid-type', L.invalidType(accept ?? ''), file))
      }
      if (maxSize !== undefined && file.size > maxSize) {
        errors.push(localizeError('file-too-large', L.maxSize(formatSize(maxSize)), file))
      }
      const customMessage = validator?.(file)
      if (typeof customMessage === 'string') {
        errors.push({ code: 'custom', message: customMessage || '文件校验未通过' })
      }

      if (errors.length > 0) {
        nextRejections.push({ file, errors })
        continue
      }

      if (!multiple) {
        if (accepted.length === 0) {
          accepted.push(file)
          nextFiles.splice(0, nextFiles.length, file)
        } else {
          nextRejections.push({
            file,
            errors: [localizeError('too-many-files', L.maxFiles(1), file)],
          })
        }
        continue
      }

      if (maxFiles !== undefined && nextFiles.length >= maxFiles) {
        nextRejections.push({
          file,
          errors: [localizeError('too-many-files', L.maxFiles(maxFiles), file)],
        })
        continue
      }

      accepted.push(file)
      nextFiles.push(file)
    }

    setRejections(nextRejections)
    onDrop?.(accepted, nextRejections)

    if (!sameFileList(nextFiles, currentFiles)) {
      if (!isControlled) setInternalFiles(nextFiles)
      onChange?.(nextFiles)
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : []
    // 立即清空原生 input，使同一文件可再次选择并触发 change
    event.target.value = ''
    handleFiles(files)
  }

  function handleDragEnter(event: ReactDragEvent<HTMLDivElement>) {
    if (!hasDragFiles(event.dataTransfer)) return
    event.preventDefault()
    if (disabled) return
    dragDepth.current += 1
    setDragState(
      dragLooksRejected(event.dataTransfer, acceptTokens, multiple, maxFiles, currentFiles.length)
        ? 'reject'
        : 'active',
    )
  }

  function handleDragOver(event: ReactDragEvent<HTMLDivElement>) {
    if (!hasDragFiles(event.dataTransfer)) return
    event.preventDefault()
    // 启用的文件 drop 区即使处于 reject 态也保持 copy，让浏览器派发 drop 事件，
    // 以便在 drop 后运行完整校验、展示拒绝原因或按名额部分接受；仅 disabled 拒绝 drop。
    if (event.dataTransfer) event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
    if (disabled) return
    setDragState(
      dragLooksRejected(event.dataTransfer, acceptTokens, multiple, maxFiles, currentFiles.length)
        ? 'reject'
        : 'active',
    )
  }

  function handleDragLeave(event: ReactDragEvent<HTMLDivElement>) {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragState('idle')
    if (hasDragFiles(event.dataTransfer)) event.preventDefault()
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    if (!hasDragFiles(event.dataTransfer)) return
    event.preventDefault()
    dragDepth.current = 0
    setDragState('idle')
    if (disabled) return
    handleFiles(getFilesFromTransfer(event.dataTransfer))
  }

  function handleRemove(index: number) {
    if (disabled) return
    const nextFiles = currentFiles.filter((_, i) => i !== index)
    if (!isControlled) setInternalFiles(nextFiles)
    onChange?.(nextFiles)
  }

  return (
    <div className={cn('w-full min-w-0 space-y-2', className)} data-disabled={disabled || undefined}>
      <div
        data-drag-state={dragState}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex w-full min-w-0 flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors shadow-inset',
          DROPZONE_STATE_CLASSES[dragState],
          disabled && 'opacity-50',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleInputChange}
          className="sr-only"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled}
          aria-describedby={hintId}
          onClick={() => inputRef.current?.click()}
        >
          <IconPlus />
          {dragState === 'active' ? L.dragActive : L.trigger}
        </Button>
        <p id={hintId} className="text-xs text-fg-muted">
          {L.hint}
        </p>
      </div>

      {rejections.length > 0 && (
        <div role="alert" className="rounded-md border border-danger bg-danger-soft p-3 shadow-card">
          <p className="text-xs font-medium text-danger">{L.rejectTitle}</p>
          <ul className="mt-1.5 space-y-1">
            {rejections.map((rejection, index) => (
              <li
                key={`${rejection.file.name}-${index}`}
                className="min-w-0 wrap-anywhere text-xs text-fg"
              >
                <span className="font-medium">{rejection.file.name}</span>
                <span className="text-fg-muted wrap-anywhere">
                  {'：'}
                  {rejection.errors.map((error) => error.message).join('；')}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {currentFiles.length === 0 ? (
        <p className="text-xs text-fg-subtle">{L.empty}</p>
      ) : (
        <ul className="space-y-1">
          {currentFiles.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
              className="flex w-full min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 shadow-card"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-xs font-medium text-fg" title={file.name}>
                  {file.name}
                </span>
                <span className="shrink-0 text-xs text-fg-subtle">{formatSize(file.size)}</span>
              </span>
              <IconButton
                variant="danger"
                size="sm"
                disabled={disabled}
                aria-label={L.remove(file.name)}
                onClick={() => handleRemove(index)}
              >
                <IconX />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
