# GitHub Pages 自动部署设计

## 集成基线

本地已有已验收的 `docs/`，远端默认分支已有自己的更新。以最新远端
`master` 为发布基线，在隔离工作树集成展示站源码和 README 入口，再加入
工作流。构建以该分支的组件库实现为准。

## 构建和发布

默认分支的推送启动一个 Pages 工作流。构建任务读取签出的代码和两份
pnpm lockfile，并上传 `docs/dist/`。部署任务等待构建完成，在
`github-pages` 环境使用 Pages 与 OIDC 所需权限发布该产物。工作流串行处理
Pages 部署。

## 发布源切换

切换现有 Pages 设置到 GitHub Actions，在默认分支首次推送后核验 Actions
运行、提交和线上内容。将 `master` 加入 `github-pages` 环境部署分支列表，
保留 `gh-pages` 的现有条目和已知可用构建。首次切换若遇到无法即时解决的
发布阻塞，可恢复原发布源。
