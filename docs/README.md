# @non/ui 组件文档

站点通过 pnpm 链接读取当前 checkout 的 `@non/ui` 源码，组件改动可直接在开发预览中查看。

## 本地运行

在仓库根目录运行以下命令，打开 Vite 输出的本地地址。

```bash
pnpm install --frozen-lockfile
pnpm -C docs install --frozen-lockfile
pnpm -C docs dev
```

## 构建与预览

```bash
pnpm -C docs typecheck
pnpm -C docs build
pnpm -C docs preview
```

`docs/dist/` 为静态站点产物。组件链接使用哈希路由，可直接打开或刷新。

## 增加组件例子

把可单独复制的 TSX 示例放进 `src/examples/`，在 `src/components.ts` 中登记页面。
预览和代码区共用示例文件，Tailwind 同时扫描文档和仓库根目录的组件源码。
