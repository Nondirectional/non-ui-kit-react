---
applies-to:
  - 'docs/**'
  - '.github/workflows/pages.yml'
---

# 组件文档站

## 本地组件库与样式

`docs/package.json` 用 `"@non/ui": "link:.."` 链接仓库根目录。根目录与
`docs/` 分别安装依赖。文档站从 `@non/ui` 的公开入口导入组件，Vite 对 React
和 React DOM 去重。该链接让预览读取当前 checkout 的源码。

```css
@import 'tailwindcss' source(none);
@import '@non/ui/tokens.css';

@source '.';
@source '../../src';
```

路径相对于 `docs/src/index.css`。组件样式的生成依赖根目录的源码扫描路径
`../../src`。快速开始从 Git 的 `master` 安装与展示站对应的组件源码，使用页面提供的 Vite
配置预打包组件库的 Markdown 相关依赖。

## 新增组件页

将可复制的独立示例放进 `docs/src/examples/`，以页面标题命名，例如
`CheckboxExample.tsx`，并默认导出预览组件。在 `docs/src/components.ts`
登记页面的 slug、标题和说明。Vite 按需加载示例组件和同文件的 `?raw`
内容，预览和复制出的 TSX 使用同一个文件。页面地址使用 `#/components/<slug>`。

示例应在文件内提供运行所需的 Provider。Markdown 示例引入
`@non/ui/markdown.css` 和代码高亮主题。ThemeToggle 示例与站点外壳共用
`non-ui-docs-theme` 存储键，使两处控件和页面主题同步。

运行 `pnpm -C docs build`，在浏览器中核对新增页面的直达、交互、复制和窄屏布局。

## 明暗与配色

页头的 `ThemeSwitcher` 将外观与配色入口合并，使用原有 `non-ui-docs-theme` 和 `non-ui-docs-palettes` 存储键，配色根据实际明暗只更新对应的一项。自定义编辑器保持独立入口。`docs/vite.config.ts` 把库的零 React 预加载入口打包成经典内联脚本，恢复两项配色和明暗类名。修改接口时同步检查 README 和快速开始的首屏接入示例；内置色板预览与 `tokens.css` 对应明暗的 `--bg`、`--surface`、`--accent` 共用一份声明。[主题配色规范](theme-palettes.md)

自定义编辑器用局部预览容器展示草稿。当前组保存后，另一组有未保存草稿时保留弹层并报告已保存的组；取消或关闭丢弃未保存草稿。页头读取 `lastWrite` 显示预设和自定义共用的持久化状态。预览颜色、已保存模式及当前站点明暗分别验证。

配色的选中态随保存值，键盘高亮随焦点。检查方向键只移动高亮，确认选择才保存，关闭后焦点回到入口。用生产构建直达组件页，在应用脚本延迟时检查首屏颜色，并在 320px 视口检查页头和配色弹层。

## GitHub Pages 自动发布

`.github/workflows/pages.yml` 在推送到远端 `master` 时安装两份锁定依赖，
构建并上传 `docs/dist/`。构建成功后，部署任务通过 `github-pages` 环境发布。
仓库 Pages 发布源须设置为 GitHub Actions，环境的分支规则须包含 `master`。

并发组设置 `queue: max`，使等待中的推送可以排队构建和部署。
`actionlint` v1.7.12 的解析器会对这个 GitHub 已支持的字段报告
`unexpected key "queue"`。发布验收以 GitHub 的推送运行、部署结果和线上页面为准。
