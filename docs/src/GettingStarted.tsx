import { CodeBlock } from './CodeBlock'

const install = `pnpm add @non/ui@github:Nondirectional/non-ui-kit-react#v0.8.0
pnpm add -D tailwindcss@^4 @tailwindcss/vite@^4`
const viteConfig = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['@non/ui'],
    include: [
      '@non/ui > react-markdown',
      '@non/ui > rehype-highlight',
      '@non/ui > remark-gfm',
    ],
  },
  resolve: { dedupe: ['react', 'react-dom'] },
})`
const styles = `@import 'tailwindcss';
@import '@non/ui/tokens.css';
@source '../node_modules/@non/ui/src';`
const providers = `import { ConfirmProvider, ToastProvider, TooltipProvider } from '@non/ui'
import App from './App'

export function Root() {
  return (
    <ConfirmProvider>
      <ToastProvider>
        <TooltipProvider>
          <App />
        </TooltipProvider>
      </ToastProvider>
    </ConfirmProvider>
  )
}`

export function GettingStarted() {
  return (
    <>
      <div className="docs-intro">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">快速开始</h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-fg-muted">
          在 Vite + React 19 项目中接入 @non/ui，然后从侧栏打开组件，试用并复制示例。
        </p>
        <a className="docs-action mt-6 inline-flex items-center gap-2" href="#/components/button">
          试用 Button <span aria-hidden="true">→</span>
        </a>
      </div>

      <div className="mt-10 space-y-9">
        <section>
          <h2 className="text-xl font-semibold">安装依赖</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            通过 Git tag 安装组件库。也可以从配套的{' '}
            <a className="docs-text-link" href="https://github.com/Nondirectional/non-ui-kit-react/tree/master/template">
              Vite 模板
            </a>开始。
          </p>
          <CodeBlock language="Shell" code={install} />
        </section>

        <section>
          <h2 className="text-xl font-semibold">配置 Vite</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            在 <code className="text-fg">vite.config.ts</code> 中启用 Tailwind 插件，
            并让 Vite 直接编译组件库提供的 TypeScript 源码。
          </p>
          <CodeBlock language="TS" code={viteConfig} />
        </section>

        <section>
          <h2 className="text-xl font-semibold">引入样式</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            在应用的 CSS 入口引入 Tailwind v4 和设计令牌。按 CSS 文件的位置调整
            <code className="mx-1 text-fg">@source</code> 的相对路径。
          </p>
          <CodeBlock language="CSS" code={styles} />
        </section>

        <section>
          <h2 className="text-xl font-semibold">接入 Provider</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            使用确认弹窗、Toast 或 Tooltip 时，在应用根部接入对应的 Provider。
          </p>
          <CodeBlock language="TSX" code={providers} />
        </section>
      </div>
    </>
  )
}
