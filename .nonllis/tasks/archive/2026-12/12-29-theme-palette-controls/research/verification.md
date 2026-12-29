# 验证记录：主题配色选择器与自定义配色弹层下沉

日期：2026-12-29
环境：Linux，Orca 内置浏览器（Chromium 内核）；生产构建 `vite preview`（127.0.0.1:4181）。未覆盖 Safari / Firefox（本机无 Safari）。

## 1. 计划路径与范围核对

- 实际代码/文档/规范改动共 **19 个路径**，与 PRD `Planned Paths` 完全一致：
  - 修改 11 个：`src/theme/palettes.ts`、`src/index.ts`、`docs/src/App.tsx`、`docs/src/components.ts`、`docs/src/index.css`、`llms.txt`、`README.md`、`CHANGELOG.md`、`.nonllis/spec/theme-palettes.md`、`.nonllis/spec/index.md`、`vitest.config.ts`。
  - 新增 6 个：`src/components/ui/CustomPaletteDialog.tsx`、`CustomPaletteDialog.test.tsx`、`ThemePaletteSelect.tsx`、`ThemePaletteSelect.test.tsx`、`docs/src/examples/CustomPaletteDialogExample.tsx`、`ThemePaletteSelectExample.tsx`。
  - 删除 2 个：`docs/src/ThemePaletteSelect.tsx`、`docs/src/CustomPaletteDialog.tsx`。
- `vitest.config.ts` 是在实施过程中透明补入 PRD `Planned Paths` 与 `Decisions` 的测试基础设施配置：Vitest 内置 `vitest:css-disable` 默认把所有 `.css?raw` 桩成 `export default ""`，为让 `ThemePaletteSelect.test.tsx` 用 `import.meta.glob` `?raw`（不引 `node:fs`）真实读取 `tokens.css` 原文做色点漂移锁，仅加 `css: { include: [/tokens\.css/] }` 放行 `tokens.css`。全仓 `src/` 其他模块与测试零 `.css` import，全量 67 个测试文件全部通过验证无影响。
- `git diff` 核对 `package.json` / `pnpm-lock.yaml` / `docs/package.json` / `docs/pnpm-lock.yaml` 均为 **0 改动**；版本号保持 `0.11.0`；未改 `agent-ui.md`、未改基础组件源码或主题 store/hook 逻辑。
- `grep -rnE "docs-palette-|docs-custom-" docs/src` → **零命中**（构建后的 `docs/dist` 中也零命中）；既有未跟踪文件 `.nonllis/.gitignore`、`.openidea/`、`AGENTS.md` 未动。

## 2. 命令验证（最后一次文件修改后执行，全部退出码 0）

- `pnpm typecheck` → exit 0（`tsc --noEmit` 通过）。
- `pnpm test` → exit 0，**67 个测试文件 / 775 个用例全部通过**。
- `pnpm -C docs build` → exit 0（`tsc --noEmit && vite build` 通过，产物含 `ThemePaletteSelectExample`、`CustomPaletteDialogExample` chunk）。

### 单测覆盖要点
- `CustomPaletteDialog.test.tsx`：默认与自定义 `storageKey`（验证默认写入 localStorage `'theme-palettes'` 的 `custom.light` 结构）；`initialMode` 初始组与关闭重开后按新 `initialMode` 进入；`open` 固定 true 时取消/Esc 只回调 `onOpenChange(false)`；状态宿主下取消、Esc、右上「关闭」、遮罩点击均关闭并归还焦点；取色器与文本输入联动与 `aria-label`、label htmlFor 关联及多实例 id 唯一；`labels` 自定义字段标签同步用于 label、取色器 aria 与错误前缀；非法 hex 的 `aria-invalid` / `ring-1 ring-danger` / `FormField` `role="alert"` / 禁用保存 / 回退 `lastValid` 预览；多字段关系错误进入单独 `role="alert"` 列表而不误标单字段 `aria-invalid`；局部预览 `--accent` 改变而根变量不变；同会话两组草稿独立保留且切组不改 `<html>` `.dark`；「恢复默认色」只改当前草稿；无外部 `key` 关闭重开丢弃非法草稿与 `lastValid` 缓存；另一组未保存时保持弹层提示且 localStorage 只写当前组 custom，再保存剩余组后关闭；`Storage.prototype.setItem` 抛错时 `persisted=false` 保持弹层显示存储告警且根 `data-palette-light` 已生效为 `custom`。
- `ThemePaletteSelect.test.tsx`：`THEME_PALETTE_SWATCH_ACCENTS` 与 `tokens.css` 原文解析出的 `:root`、`.dark`、三个预设 `[data-palette-*]` 块的 `--accent` 逐一相等；默认与自定义明暗/配色存储键读取、深色 aria-label；`custom` 项仅在有保存自定义时出现、切回预设保留 custom 记录；`paletteNames` 单键覆盖不丢其余默认名；明暗切换后两组预设独立记忆与根 `data-palette-light`/`dark` 正确；存储写入抛错显示内联非 fixed 提示条且可关闭；同 key 两个 `ThemePaletteSelect` 实例 + 外部 `useThemePalette` 探针共享 store 同步（切预设同步、外部保存自定义后两个下拉同时变 `自定义` 且出现第 5 个选项）；编辑按钮打开弹层 Esc 后焦点归还编辑按钮；无外部 `key` 重开丢弃草稿。

### 首轮独立评审问题与修复复验记录（全部发生在最后一次全量命令通过之前）

首轮独立只读评审（runId `del_88t5fj_1qa0`）提出 1 个 major、1 个 minor，均已修复并全量复验通过：

1. **major 修复（提示条在固定高度 `h-15` 页头内撑破布局）**：
   - 原实现把提示条作为第二行内联块放在 `flex-col` 容器内，提示出现时组件总高约 92~98px，在固定 60px（含边框 61px）的页头内会上下溢出并遮挡正文。
   - 修复：`ThemePaletteSelect` 根容器加 `relative`（高度恒等于第一行控件行高），提示卡片改为 `absolute right-0 top-full z-50 mt-2 flex w-56 max-w-full ...`（非 `position: fixed`，不占文档流高度；`max-w-full` 相对外层容器宽度封顶，数学上保证提示卡片左右边界不超出 wrapper 范围）。同步给示例 `<ThemePaletteSelect>` 传 `className="w-full max-w-sm"` 让示例容器撑满卡片内容宽度。
   - 同步更新了 PRD（Requirements/Decisions/Acceptance）、`llms.txt`、`.nonllis/spec/theme-palettes.md` 三处关于提示条的描述，保证文档与实现一致。
   - 单测更新：断言提示卡片 `absolute`、`max-w-full` 且不含 `fixed`，父容器含 `relative`。
   - **真实浏览器复验**（修复后新构建 `vite preview` 端口 4184，页内同一 `MEASURE` 函数在提示前/后采集原始浮点矩形，`Storage.prototype.setItem` 临时替换为抛错后恢复，真实点击页头下拉选预设触发写入失败）：
     - **桌面 1280×900**：提示出现前后 `headerTop=0`、`headerBottom=61`、`headerHeight=61`、`innerHeight=60`、`comboTop=10.5`、`comboBottom=49.5`、`editTop=14`、`editBottom=46` 全部**逐位相等（`===`）**，下拉与编辑按钮均在页头矩形内。页头提示卡片 `left=966.5, right=1136.5, width=170`（`max-w-full` 相对 wrapper 收缩生效），示例提示卡片 `left=515.5, right=739.5, width=224`，两条均 `position=absolute`、`insideViewport=true`、`hitOnTop=true`（`elementFromPoint` 命中提示卡片自身，未被遮挡）；`docScrollWidth=1265` 与提示前完全一致。点关闭按钮后页头提示消失；恢复 `setItem` 后提示逻辑正常。
     - **320×800**（两轮选不同预设 `松绿`/`暖橙` 保证触发新 `lastWrite`）：前后 `headerTop=0`、`headerBottom=61`、`headerHeight=61`、`innerHeight=60`、`comboTop=10.5`、`comboBottom=49.5`、`comboRight=200.015625`、`editTop=8`、`editBottom=52` 全部**逐位相等**。页头提示卡片 `left=104.015625, right=248.015625`（宽 144px，`max-w-full` 封顶），示例提示卡片 `left=54, right=251`（宽 197px），两条均 `insideViewport=true`、`hitOnTop=true`、`position=absolute`；`docScrollWidth=305` 与提示前一致且 `<= 320`。关闭按钮可正常关闭页头提示。
     - 人工查看新截图 `/tmp/orca-browser-screenshots/a5c32e59-a782-4828-9962-b4b07d96eb5a-screenshot.png`（320px 浅色松绿/暖橙下页头与示例两条提示卡片完整落在视口内、文字换行与关闭按钮清晰可读，页头下拉/编辑/明暗按钮位置完全不变）与 `/tmp/orca-browser-screenshots/39f666b1-6910-4b14-a631-4ff6c4015b43-screenshot.png`（桌面）。
2. **minor 修复（`useThemePalette` 上移到外层常驻订阅）**：
   - `CustomPaletteDialog` 外层在 `if (!open) return null` 之前无条件调用 `useThemePalette(storageKey)`，把 `customPalettes` 与 `saveCustomPalette` 作为 props 传入会话子组件；会话子组件不再自己调用 hook，仍仅在 `open` 为真时挂载以保留天然草稿重置。这样 `open={false}` 独立挂载弹层时也会同步已存储配色到 `<html>`，且开关弹层不再反复订阅/退订。
   - 新增单测「外层常驻订阅 useThemePalette：open=false 挂载时即将存储配色同步到 `<html>` 根属性」验证预写 `light:ocean`/`dark:pine` 时 `open={false}` 渲染后根 `data-palette-light='ocean'`、`data-palette-dark='pine'` 生效且无弹层 DOM。
   - 附带完善首轮评审的非阻断小备注：`CustomPaletteDialogExample` 补 `lastWrite` 最近写入状态展示（`role="status"`），并同步修正 PRD 描述。

上述修复完成后，最后一次全量 `pnpm typecheck` / `pnpm test`（67 文件 / 775 用例）/ `pnpm -C docs build` 均退出码 0 通过（`stat` 核对所有源码/测试/文档最后修改时间早于全量通过时间）。

## 3. 浏览器实测（生产构建 `vite preview`，真实可信输入 click / fill / keypress，独立后台标签页）

### 3.1 页头迁移回归与八组合（实测记录保存在本轮脚本输出 `/tmp/palette-part1.json`）
- 初始页头与示例两个下拉同 key 时 `aria-label` 均为 `配色：深色 · 默认紫`。页头下拉初始选项数 **4**（无已保存 custom 时无 `custom` 项）。
- 页头下拉选 `海蓝`（当前深色组）：`<html data-palette-dark>` 变为 `'ocean'`，页头与示例下拉 `aria-label` 同步变为 `配色：深色 · 海蓝`，`localStorage['non-ui-docs-palettes']` 为 `{"light":"default","dark":"ocean"}`；**整页 reload 后仍保持** `配色：深色 · 海蓝`。
- 明暗独立记忆：切到浅色组下拉显示 `配色：浅色 · 默认紫`，切回深色组恢复 `配色：深色 · 海蓝`。
- 8 组「预设 × 明暗」实测（页头真实点击切换，`main h1` 正文与打开的下拉选项文字对比度，合成有效背景计算）：
  - 浅色组正文对比度：default **16.98**、ocean **14.94**、pine **15.03**、amber **14.73**；下拉选项文字对比度分别为 **16.25 / 15.79 / 15.97 / 15.70**。
  - 深色组正文对比度：default **16.32**、ocean **16.93**、pine **16.70**、amber **17.17**；下拉选项文字对比度分别为 **14.24 / 15.65 / 15.24 / 15.92**。
  - 8 组均远超 4.5:1，弹层（下拉 listbox）正确继承当前配色表面与文字 token；实测中根 `data-palette-light`/`data-palette-dark` 均与所选预设一致。

### 3.2 `CustomPaletteDialog` 示例页全流程（`#/components/custom-palette-dialog`，浅色站点模式下实测）
- **直达与初始组**：点击「编辑浅色自定义配色」打开弹层，标题「编辑自定义配色」、保存按钮「保存浅色」、浅色 radio 选中。
- **局部预览隔离**：记录根计算 `--accent`/`--bg`（当时为暖橙 `#ad4408` / `#fbf5ed`），用真实 `fill` 把草稿主色改为 `#6B21A8` 后，预览容器 `getComputedStyle(...).getPropertyValue('--accent')` 变为 `'#6B21A8'`，而根元素计算 `--accent`/`--bg` **完全不变**（仍为 `#ad4408`/`#fbf5ed`）。截图确认外层弹层仍是站点暖橙主题色，预览卡片为自定义紫色，隔离清晰。
- **非法格式**：填入 `#GGGGGG` 后保存按钮禁用、`aria-invalid="true"`、类含 `ring-danger`、错误文案「主色：请输入 #RRGGBB 六位十六进制色号。」可见、预览切到「上次有效预览」。
- **关系错误**：依次填入合法主色 `#6B21A8`、背景 `#FFFFFF`、卡片 `#000000` 后显示「配色组合需要调整：」关系告警列表且保存禁用，单字段 `aria-invalid` 不误标（为 `null`）。
- **两组草稿与保存保持/关闭**：
  - 浅色未保存草稿 `#6B21A8`、深色未保存草稿 `#5FD7A3` 在会话内来回切组互不丢失，切组时 `<html>.dark` 保持 false 不变（局部预览切深色预览卡片，外层站点仍浅色）。
  - 点「保存浅色」：弹层保持打开，出现状态提示「已保存浅色自定义配色，另一组草稿尚未保存。」；页头下拉实时变为 `配色：浅色 · 自定义`；localStorage `custom.light.active === true` 且 **`custom.dark` 尚不存在**（未提交另一组）。
  - 切到深色（草稿仍为 `#5FD7A3`）点「保存深色」：因浅色已无未保存改动，弹层自动关闭；localStorage 同时含 `custom.light` 与 `custom.dark` 且 `active=true`，根 `data-palette-light`/`dark` 均为 `'custom'`。
- **无外部 `key` 会话重置与焦点归还**：
  - 重开后草稿为已保存 `#6B21A8`；填入非法 `#ZZZZZZ` 后按真实 `Escape`：弹层关闭且 0.4s 后 `document.activeElement` 精确为「编辑浅色自定义配色」按钮；再次打开输入框恢复为 `'#6B21A8'`、无错误残留、显示「实时预览」。点「取消」同样关闭并归还焦点到该打开按钮。
- **页头 `custom` 切换与再激活**：页头下拉此时有 **5 个选项**且 `自定义` `aria-selected="true"`，其 `custom` 色点 inline background 为 `rgb(107, 33, 168)`（即 `#6B21A8`）；切到 `海蓝` 后 `data-palette-light='ocean'` 且 `custom` 选项仍在；重新选择 `自定义` 后 `data-palette-light='custom'`、`--custom-light-accent` 恢复为 `#6B21A8`、页头标签为 `配色：浅色 · 自定义`。

### 3.3 `ThemePaletteSelect` 示例页双实例联动（`#/components/theme-palette-select`）
- 页面同时存在页头与示例 **2 个 combobox**（初始均显示 `配色：浅色 · 自定义`，同 store 同步）。
- 在示例下拉选 `松绿` 后：示例与页头下拉 `aria-label` 同时为 `配色：浅色 · 松绿`，根 `data-palette-light` 同时为 `'pine'`。
- 在示例内聚焦并点击示例自己的「编辑自定义配色」按钮 → 弹层打开 → 真实 `Escape` 关闭后 `document.activeElement` 精确等于**示例内**编辑按钮（不是页头编辑按钮，也不是 body）。
- 点「还原为默认配色」后：两个下拉均为 `配色：浅色 · 默认紫`，根 `data-palette-light` 与 `data-palette-dark` 均恢复为 `'default'`。

### 3.4 320px 视口与移动端 bottom sheet
- `viewport --width 320 --height 800` 下页头几何实测：
  - `document.documentElement.scrollWidth = 305`、`body.scrollWidth = 305`（均 `<= 320`）；
  - 品牌图标右缘 `40`、页头下拉 `104..200`（宽 96px，`max-w-24` 生效）、编辑按钮 `204..248`、明暗切换按钮 `256..300`（`<= 320`）——`noOverlap = true`，相邻控件无任何重叠。320px 下模式徽标 CSS 隐藏使页头紧凑，DOM 文本与 aria 语义仍在。
- 320px 打开 `CustomPaletteDialog` 实测呈标准 bottom sheet：`position: fixed`，矩形 `left=0, right=320, width=320, bottom=800`（贴底全宽），`fitsViewport = true`，弹层自身 `scrollWidth <= clientWidth + 1` 无内部横向溢出，取色器与 hex 输入框均在弹层左右边界内，页面 `scrollWidth = 320`；在 bottom sheet 内真实 `fill` 主色输入正常生效，`Escape` 正常关闭。
- 人工查看截图：
  - 桌面弹层截图 `/tmp/orca-browser-screenshots/d59b97b0-e9bb-4c50-81a9-818688100d4d-screenshot.png`（浅色暖橙站点 + 紫色局部预览卡片清晰可读）；
  - 320px 页头截图 `/tmp/orca-browser-screenshots/64495911-9721-42ed-8767-9bb075657156-screenshot.png`（页头紧凑无重叠）；
  - 320px 深色 bottom sheet 截图 `/tmp/orca-browser-screenshots/d057a5ce-e0c4-4f7a-b478-cc71e8a9346c-screenshot.png`（深色弹层内浅色预览卡片对比鲜明，字段、按钮全部可读且在视口内）。

### 3.5 环境现场恢复与清理
- 测试结束将 localStorage `'non-ui-docs-theme'` 与 `'non-ui-docs-palettes'` 移除还原为进入前的 `null`（初始记录两者均为 null、`default/default`），执行 `viewport --reset` 并 reload，确认根 `data-palette-light/dark` 回到 `default/default`、存储为 `null`。
- 关闭本次新建的临时浏览器标签页，`tab list` 返回 `{"tabs": []}`（本工作树无其他浏览器标签，未影响用户任何标签）。
- 按 PID 停止预览进程并 kill pnpm wrapper，端口 4181/4182/4183/4184 均 curl 返回 `000`（服务已停止），最终 `tab list` 返回 `{"tabs": []}` 且无任何残留 `vite preview` 进程。

## 4. 已知未验证边界
- Safari 与 Firefox 未实测（本机无 Safari；弹层复用包内既有 `AppDialog`/`Select`/`SegmentedControl`，取色器伪元素样式同时写了 `::-webkit-color-swatch*` 与 `::-moz-color-swatch`）。
- 原生系统取色弹窗（OS color picker）未在自动化中点开（避免弹出系统对话框遮挡桌面）；其 `onChange` 事件到草稿/文本框/预览的链路已由单测覆盖，真实浏览器验证了配对 hex 文本输入的完整链路。
