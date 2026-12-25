# P0-1 入口体积

Node 24.24.0、Vite 8.2.2、React 19.2.8。依赖安装后分别测量旧实现和新实现。
通过 Vite build API 设置 configFile=false、write=false、lib.formats=['es']，
虚拟入口从 src/index.ts 只重导出 Table 或 DataTable。外置 react、react-dom 及其子路径。
对单个 JS chunk 计算 Buffer.byteLength 和 zlib.gzipSync 长度，并检查 chunk.modules 中含 @tanstack 的路径数。

| 入口 | JS 字节 | gzip 字节 | TanStack 模块数 |
| --- | ---: | ---: | ---: |
| Table 前后 | 2902 | 1185 | 0 |
| DataTable 前 | 136991 | 39313 | 0 |
| DataTable 后 | 194980 | 54110 | 39 |

DataTable 增加 14797 gzip 字节（14.45 KiB）。这是库模式的对照值，应用端分包、压缩和共享依赖会影响实际传输量。
