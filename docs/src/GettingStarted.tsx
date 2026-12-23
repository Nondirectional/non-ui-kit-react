import { CodeBlock } from './CodeBlock'

const install = `pnpm add @non/ui@github:Nondirectional/non-ui-kit-react#master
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
@source '../node_modules/@non/ui/src';

@layer base {
  body {
    background: var(--bg);
    color: var(--fg);
  }
}`
const appearance = `import { THEME_PALETTES, ThemeToggle, useTheme, useThemePalette } from '@non/ui'

const modeKey = 'my-app-mode'
const paletteKey = 'my-app-palettes'
const labels = { default: '默认紫', ocean: '海蓝', pine: '松绿', amber: '暖橙' }

export function AppearanceSettings() {
  const { resolvedTheme } = useTheme(modeKey)
  const { palettes, setPalette } = useThemePalette(paletteKey)

  return (
    <div>
      <ThemeToggle storageKey={modeKey} />
      <label>
        {resolvedTheme === 'light' ? '浅色配色' : '深色配色'}
        <select
          value={palettes[resolvedTheme]}
          onChange={(event) => {
            const palette = THEME_PALETTES.find((id) => id === event.currentTarget.value)
            if (palette) setPalette(resolvedTheme, palette)
          }}
        >
          {THEME_PALETTES.map((id) => (
            <option key={id} value={id}>{labels[id]}</option>
          ))}
        </select>
      </label>
    </div>
  )
}`
const preload = `<script>
  (() => {
    const root = document.documentElement

    let theme = 'system'
    try {
      const storedTheme = localStorage.getItem('my-app-mode')
      if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
        theme = storedTheme
      }
    } catch {}

    const dark =
      theme === 'dark' ||
      (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    root.classList.toggle('dark', dark)

    let storedPalettes
    try {
      storedPalettes = JSON.parse(localStorage.getItem('my-app-palettes') || 'null')
    } catch {}

    function readPalette(mode) {
      const value =
        storedPalettes && typeof storedPalettes === 'object' && !Array.isArray(storedPalettes)
          ? storedPalettes[mode]
          : undefined
      return value === 'default' || value === 'ocean' || value === 'pine' || value === 'amber'
        ? value
        : 'default'
    }

    root.dataset.paletteLight = readPalette('light')
    root.dataset.paletteDark = readPalette('dark')
  })()
</script>`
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
            安装与本站示例对应的主分支版本。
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
            在应用的 CSS 入口引入 Tailwind v4 和设计令牌，明暗与四套配色都由
            <code className="mx-1 text-fg">tokens.css</code> 提供。按 CSS 文件的位置调整
            <code className="mx-1 text-fg">@source</code> 的相对路径。
          </p>
          <CodeBlock language="CSS" code={styles} />
        </section>

        <section>
          <h2 className="text-xl font-semibold">切换明暗与配色</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            <code className="text-fg">useTheme</code> 读取当前生效的明暗，再用
            <code className="mx-1 text-fg">useThemePalette</code> 为浅色和深色分别选择并保存配色。
            默认存储键为 <code className="text-fg">theme</code> 和
            <code className="mx-1 text-fg">theme-palettes</code>；多应用同域时传独立键，首屏脚本也要使用相同的键。
          </p>
          <CodeBlock language="TSX" code={appearance} />
        </section>

        <section>
          <h2 className="text-xl font-semibold">恢复首屏主题与配色</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            把下面的同步经典脚本放在 <code className="text-fg">index.html</code> 的
            <code className="mx-1 text-fg">&lt;head&gt;</code> 中、应用入口之前，
            在页面首次绘制前恢复明暗类名和两边的配色属性。
          </p>
          <CodeBlock language="HTML" code={preload} />
          <p className="mt-3 text-sm leading-6 text-fg-muted">
            若使用单独构建的预加载入口，也可从
            <code className="mx-1 text-fg">@non/ui/theme/preload</code>
            引入零 React 的 <code className="mx-1 text-fg">applyStoredPalettes</code> 与
            <code className="mx-1 text-fg">applyStoredTheme</code>，并传入相同的存储键。
          </p>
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
