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
`../../src`。快速开始面向从 Git tag 安装依赖的项目，使用页面提供的 Vite
配置预打包组件库的 Markdown 相关依赖。

## 新增组件页

将可复制的独立示例放进 `docs/src/examples/`，在 `docs/src/components.ts`
登记默认导出的示例组件和同文件的 `?raw` 导入。共用文件可使预览和复制出的
TSX 保持一致。页面地址使用 `#/components/<slug>`。

运行 `pnpm -C docs build`，在浏览器中核对新增页面的直达、交互、复制和窄屏布局。

## GitHub Pages 自动发布

`.github/workflows/pages.yml` 在推送到远端 `master` 时安装两份锁定依赖，
构建并上传 `docs/dist/`。构建成功后，部署任务通过 `github-pages` 环境发布。
仓库 Pages 发布源须设置为 GitHub Actions，环境的分支规则须包含 `master`。

并发组设置 `queue: max`，使等待中的推送可以排队构建和部署。
`actionlint` v1.7.12 的解析器会对这个 GitHub 已支持的字段报告
`unexpected key "queue"`。发布验收以 GitHub 的推送运行、部署结果和线上页面为准。
