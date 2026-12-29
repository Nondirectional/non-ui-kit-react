import { defineConfig } from 'vitest/config'

// 与 work-dispatcher frontend 的测试形态对齐（其 vitest 配置内联在 vite.config.ts）：
// jsdom + globals + setupFiles（jest-dom / Radix 与 matchMedia 的 jsdom stub）。
// 包内测试与组件同目录共置（*.test.tsx），无 e2e 目录，无需 exclude。
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // 仅放行 tokens.css 走真实 Vite 处理，使 ThemePaletteSelect 色点测试能用 ?raw 读取令牌原文；
    // 其余 CSS 仍按 Vitest 默认空桩处理（包源码本身不 import 任何 .css）。
    css: { include: [/tokens\.css/] },
  },
})
