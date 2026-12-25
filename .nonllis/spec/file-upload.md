---
applies-to:
  - 'src/components/ui/FileUpload.tsx'
  - 'src/components/ui/FileUpload.test.tsx'
  - 'docs/src/examples/FileUploadExample.tsx'
---

# FileUpload 的拖放与文件契约

`FileUpload` 只做 HTML5 文件选择、拖拽与校验，不做上传传输。`File[]` 与拒绝原因经 `onChange` / `onDrop(accepted, rejections)` 交给调用方；组件内零 HTTP/fetch/XHR。不要在组件里封装上传请求、图片预览或粘贴上传，也不要为调用方暴露 headless hook 或 `name` prop。

## 文件拖放只拦截文件，reject 态仍允许 drop

- `document` 级 `dragover`/`drop` 守卫只在 `hasDragFiles(event.dataTransfer)` 为真时 `preventDefault()`；`types` / `files` / `items(kind=file)` 任一形态命中即算文件。局部拖拽处理器同样按文件判定，文字、URL 与 DOM 元素的拖放不得被吞掉，否则会破坏页面上其他拖放目标。
- 守卫按挂载实例计数，仅在有实例时监听，卸载最后一个实例时解绑；并尊重其他处理器已调用的 `preventDefault()`。
- 启用的 drop 区在 `dragover` 时 `dropEffect` 恒为 `'copy'`，即使 `data-drag-state="reject"` 也不能设为 `'none'`——真实浏览器会因 `none` 抑制 `drop` 事件，导致 `onDrop`、拒绝原因或部分接受永不触发。reject 只通过 `border-danger bg-danger-soft` 视觉提示；只有 `disabled` 才设 `'none'`。

```tsx
// Bad：拒绝预览同时屏蔽 drop，onDrop(accepted, rejections) 收不到事件
event.dataTransfer.dropEffect = rejected ? 'none' : 'copy'

// Good：视觉与投放分离，drop 后再做完整校验
event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
setDragState(rejected ? 'reject' : 'active')
```

## accept、数量与重置

- `accept` 同时写入隐藏 `<input accept>` 并自行校验（拖拽会绕过选择器）。MIME 支持精确类型与 `image/*`；扩展名用 `file.name.toLowerCase().endsWith(token)` 比较，大小写不敏感且兼容 `.tar.gz` 复合后缀；`file.type` 为空时回退后缀匹配。
- 拖拽期 `DataTransferItem` 没有文件名与大小：仅在全部 token 都是 MIME 时才按已知 MIME 预判 `reject`；含扩展名 token 时保守显示 `active`，避免把可由后缀放过的文件误标拒绝。
- 每次选择/拖放后立即清空 `event.target.value = ''`，以支持重复选择同一文件。因此 `name` 无法用于原生表单自动提交，不要暴露 `name`；调用方应以 `onChange` / `onDrop` 持有的 `File[]` 构造 `FormData` 上传。
- `multiple=false` 时仅首个通过校验的文件替换已有列表，其余候选以 `too-many-files` 拒绝；`maxFiles` 按已有列表长度累计。全部文件被拒绝时仍调用 `onDrop`，但列表不变则不调用 `onChange`。移除按渲染行索引，只调用 `onChange`、不调用 `onDrop`。

## 无障碍与窄屏

- 用 `div` 根 + 原生 `button` + 隐藏 `input`（`tabIndex={-1} aria-hidden="true"`），不用 `<label>` 作根，避免文件对话框双次弹出与读屏重复朗读。按钮 `aria-describedby` 指向提示文本，移除按钮 `aria-label` 含文件名，焦点环走 `--focus`。
- 颜色全走语义 token、零 `dark:` 分支；拖拽态类串查表一次取一条。320px 下 `min-w-0` + `truncate`（已选文件名，配 `title`）与 `wrap-anywhere`（拒绝提示的文件名与原因），避免超长名称横向溢出。
- 回归时运行 `pnpm typecheck`、`pnpm test`、`pnpm -C docs build`，并核对 `src/test/llms.test.ts` 的导出与 `llms.txt` 双向锁；浏览器侧用隔离端口验证 320px 溢出、键盘激活、CDP 文件拖放 `dropEffect` 与拒绝反馈（CDP 合成拖放不等同系统 OS 拖拽，需如实说明）。
