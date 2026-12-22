# 配置 GitHub Actions 自动部署组件展示站

Tier: normal

## Goal

每次代码推送到 GitHub 仓库的默认分支 `master` 时，自动构建并更新现有的 @non/ui GitHub Pages 展示站。

## Requirements

- 添加一个在 `master` 收到推送时运行的 GitHub Actions 工作流。用仓库声明的 pnpm 和两份 lockfile 安装根目录及 `docs/` 的依赖，再运行 `pnpm -C docs build`（见 `docs/package.json`）。`docs/` 通过本地链接使用触发提交中的组件库。
- 将 `docs/dist/` 上传为 Pages 构建产物。只有构建通过的默认分支运行才能在 `github-pages` 环境部署，并避免并发部署覆盖较新的版本。
- 在远端最新 `master` 上集成已验收展示站的 `docs/` 源码、相关 README 入口和新工作流。保留远端主分支历史，遵循仓库的分支规则。
- 将仓库的 Pages 发布源切换到 GitHub Actions，沿用 `https://nondirectional.github.io/non-ui-kit-react/`，保留现有 `gh-pages` 产物作为回退来源。切换后等待本次自动部署完成并实际验证。

## Acceptance Criteria

- [x] 展示站源码与工作流位于远端默认分支。两份 lockfile 可冻结安装，工作流成功构建 `docs/dist/`。
- [x] 普通推送到 `master` 后，GitHub Actions 自动执行构建及 Pages 部署。首轮成功运行的 GitHub Actions 记录与触发提交可以对照。
- [x] Pages 发布设置显示使用 GitHub Actions。原 HTTPS 地址可以打开，静态资源正常加载，六个组件链接直达和刷新可用。

## Plan

1. 基于远端主分支集成站点源码和工作流，在隔离目录验证构建，完成独立评审。
2. 按仓库分支规则发布工作提交并切换 Pages 发布源，跟踪 Actions 运行至成功。
3. 用线上地址验收并记录该次部署。

## Verification

- 远端发布提交为 `f0d3ef46c2956e42225983634a74bd36297b07fc`，基于 `e3e547c` 快进推送。展示站源码与首版验收提交 `ffd349a` 一致。
- 两份冻结 lockfile 安装、文档生产构建、库类型检查和 391 项测试通过。独立复审通过。针对 v1.7.12 的旧 schema 仅过滤 `actionlint` 的 `queue` 诊断，GitHub 服务端成功解析并运行了完整工作流。
- [首次 push 自动部署](https://github.com/Nondirectional/non-ui-kit-react/actions/runs/51085330187) 的构建与部署均成功。Pages 源为 GitHub Actions，环境允许 `master`，原 `gh-pages` 规则保留。
- 原 HTTPS 地址的 HTML、JS 与 CSS 和该版构建一致。Chromium 验证六个组件页直达、刷新、复制、关键交互及窄屏导航。
