# FileUpload 设计契约

> 配套 `prd.md`。参考 `/tmp/non-ui-dropzone-ref.RYh8v3/README.md`、`src/index.tsx`、`src/utils/index.ts`（MIT，HEAD `bbc1764`）；仅借鉴交互与语义，不复制其第三方依赖。

## 1. 公开 API（`src/components/ui/FileUpload.tsx`，经 `src/index.ts` 导出）

```ts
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
  trigger: string            // 默认「选择文件」
  dragActive: string         // 默认「松开即可添加文件」
  hint: string               // 默认「或将文件拖到此处」
  empty: string              // 默认「尚未选择文件」
  rejectTitle: string        // 默认「未通过校验的文件」
  remove: (name: string) => string // 默认 name => `移除 ${name}`
  maxSize: (limit: string) => string // 默认 limit => `文件大小不能超过 ${limit}`
  maxFiles: (max: number) => string  // 默认 max => `最多选择 ${max} 个文件`
  invalidType: (accept: string) => string // 默认 accept => `文件类型须为 ${accept}`
}

export interface FileUploadProps {
  /** 受控已选文件列表；传入即由调用方持有状态 */
  value?: File[]
  /** 非受控初始值；与 value 同时传入时以 value 为准 */
  defaultValue?: File[]
  /** 已选列表变化（新增接受、移除单个、清空）时调用，参数为变更后的完整列表 */
  onChange?: (files: File[]) => void
  /** 每次选择/拖放完成时调用（无论是否有拒绝），语义对齐 react-dropzone */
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
```

> 每次选择后都会重置原生 `input.value`，因此不提供 `name`、也不能依赖原生表单自动提交文件；调用方应以 `onChange`/`onDrop` 持有的 `File[]` 自行构造 `FormData` 上传。

## 2. 状态与事件契约

- **单一来源**：`const isControlled = value !== undefined`；`currentFiles = isControlled ? value : internalFiles`。受控模式组件绝不写入 `internalFiles`。
- **一次输入的处理顺序**（`input change` 或 `drop`）：
  1. 禁用时直接返回；从事件取 `FileList`/`File[]`（空列表仅重置 input，不触发回调）。
  2. 逐个候选文件按 `accept` → `maxSize` → `validator` 校验，收集全部错误码到 `FileUploadRejection.errors`（单文件可多项原因）。
  3. 按 `multiple` 与已有 `currentFiles` 计算可接纳名额：`multiple=false` 时仅首个通过校验的文件替换已有列表，其余候选以 `too-many-files` 拒绝；`multiple=true` 时追加通过文件至 `maxFiles`（无 `maxFiles` 不限制），超额文件以 `too-many-files` 加入拒绝列表。
  4. 立即 `input.value = ''`，使同一文件可再次选择。
  5. 拒绝列表覆盖组件内 `role="alert"` 展示（非追加：每次输入刷新为本次拒绝结果；移除文件不清空拒绝列表，避免误报已修正）。
  6. `onDrop(nextAccepted, rejections)` 始终调用（即使拒绝非空）；仅当 `nextFiles` 与 `currentFiles` 逐项对象引用不同时调用 `onChange(nextFiles)`；非受控模式同步 `internalFiles = nextFiles`。
- **移除**：按渲染行索引过滤（避免受控模式重建 File 对象导致的身份失效）；非受控即时更新，受控仅发 `onChange(nextFiles)`；不触发 `onDrop`；不改动拒绝列表。
- **拖拽状态机**：`data-drag-state="idle|active|reject"`；`dragenter/dragover` 调 `preventDefault()` 并按计数器进入 active，`dragover` 根据 `dataTransfer.items` 的 MIME（若有且明确）预判 `reject`；`dragleave` 计数归零回 idle；`drop` 归零并处理文件；模块级 document `dragover/drop` 阻止默认行为，避免文件拖到区域外时浏览器导航（组件卸载时解绑，多实例共用一套监听）。

## 3. accept 匹配（纯函数，位于同文件或内部模块）

- 解析 `accept` 为 token 列表：`.ext`（小写）、`type/*`、`exact/type`；`*/*` 接受全部。
- 文件有非空 `type` 时先按 MIME 匹配；MIME 不匹配但有扩展名 token 时回退按 `file.name` 小写后缀匹配；`file.type` 为空时只按扩展名匹配（覆盖 jsdom/部分系统文件类型缺失）。
- 隐藏 `<input accept>` 原样透传 `accept`，让系统选择器先行过滤；组件校验仍强制执行（拖拽与选择器绕过均有效）。

## 4. 可访问性与布局

- 根容器 `<div>` 承载拖拽事件与虚线边框（`border-border-strong`，拖拽 active 时 `border-accent bg-accent-soft`，reject 时 `border-danger bg-danger-soft`），`data-drag-state` 供样式与测试断言；只对确认为文件的拖放调用 `preventDefault()`，不干扰文字/URL/DOM 拖放。拖拽期 reject 态仅作视觉提示，`dropEffect` 仍为 `copy`（仅 `disabled` 为 `none`），保证 drop 事件到达后执行完整校验、拒绝原因展示或部分接受。
- 内部触发按钮为原生 `<button type="button">`（`aria-describedby` 指向提示/约束文本，`disabled={disabled}`，`focus-visible:ring-2 focus-visible:ring-focus`）；隐藏 `<input type="file" className="sr-only" tabIndex={-1} aria-hidden="true">` 由按钮 click 触发，避免 `<label>` 双弹窗与重复朗读。
- 已选列表为 `<ul>`，每行显示文件名（`truncate min-w-0`）、格式化大小与 `IconButton`（`variant="danger" size="sm"`，`aria-label={labels.remove(file.name)}`）。
- 拒绝列表 `<ul role="alert">`，每条显示文件名与错误原因（`wrap-anywhere` 保证超长名称/错误在 320px 不溢出），使用 `text-danger` / `bg-danger-soft`。
- 窄屏（320px）：外层 `w-full min-w-0`，触发区 `flex flex-col items-center gap-2 text-center`，列表行 `flex items-center justify-between gap-2`；不出现颜色字面量、不使用 `dark:` 前缀。

## 5. 验证边界

- jsdom 单元测试覆盖：点击/键盘、拖拽模拟、accept/MIME/后缀/通配符、maxSize/maxFiles/multiple、validator/getErrorMessage/labels、禁用、受控/非受控、移除、重复选择、暗色容器类串不变式（`renderInTheme`）。
- 文档站构建与示例覆盖组件接线与复制源；真实系统文件对话框、OS 拖拽、320px 真实渲染与跨浏览器行为无法在 jsdom 中验证，需在获批实施后如实报告验证/未验证项；本轮禁止启动/停止已有 Vite 服务，因此不主动接管浏览器预览服务。
