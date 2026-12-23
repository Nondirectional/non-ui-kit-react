import { CodeBlock } from './CodeBlock'

const install = `pnpm add @non/ui@github:Nondirectional/non-ui-kit-react#master
pnpm add -D tailwindcss@^4 @tailwindcss/vite@^4

# 本地联调：改为指向包含自定义配色接口的 checkout
# pnpm add @non/ui@link:../non-ui-kit-react`
const viteConfig = String.raw`import { fileURLToPath } from 'node:url'
import { build, defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const preloadId = 'virtual:non-ui-theme-preload'
const preloadDriver = [
  "import { applyStoredPalettes, applyStoredTheme } from '@non/ui/theme/preload'",
  "applyStoredTheme('my-app-mode')",
  "applyStoredPalettes('my-app-palettes')",
].join('\n')

async function bundlePreload(mode: 'development' | 'production') {
  const result = await build({
    configFile: false,
    root: projectRoot,
    mode,
    logLevel: 'silent',
    plugins: [{
      name: 'non-ui-theme-preload-driver',
      resolveId(id) {
        return id === preloadId ? preloadId : null
      },
      load(id) {
        return id === preloadId ? preloadDriver : null
      },
    }],
    build: {
      write: false,
      copyPublicDir: false,
      rolldownOptions: {
        input: preloadId,
        output: { format: 'iife', entryFileNames: 'theme-preload.js' },
      },
    },
  })
  const outputs = Array.isArray(result) ? result : [result]
  const files = outputs.flatMap((output) => ('output' in output ? output.output : []))
  const [file] = files
  if (
    files.length !== 1 ||
    file?.type !== 'chunk' ||
    file.imports.length > 0 ||
    file.dynamicImports.length > 0
  ) {
    throw new Error('@non/ui/theme/preload 必须打包为单个经典脚本')
  }
  return file.code.replace(/<\/script/gi, '<\\/script')
}

function themePreloadPlugin(): Plugin {
  let command: 'build' | 'serve' | undefined
  let buildPreload: Promise<string> | undefined
  return {
    name: 'non-ui-theme-preload-html',
    configResolved(config) {
      command = config.command
    },
    transformIndexHtml: {
      order: 'pre',
      async handler() {
        const code = command === 'build'
          ? await (buildPreload ??= bundlePreload('production'))
          : await bundlePreload('development')
        return [{ tag: 'script', children: code, injectTo: 'head' }]
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), themePreloadPlugin()],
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
const appearance = `import {
  THEME_PALETTES,
  ThemeToggle,
  useTheme,
  useThemePalette,
  type CustomPaletteColors,
  type ThemePaletteMode,
} from '@non/ui'

const modeKey = 'my-app-mode'
const paletteKey = 'my-app-palettes'
const labels = { default: '默认紫', ocean: '海蓝', pine: '松绿', amber: '暖橙' }
const customColors: Record<ThemePaletteMode, CustomPaletteColors> = {
  light: { accent: '#6B21A8', background: '#F8F1FE', surface: '#FFFFFF' },
  dark: { accent: '#C084FC', background: '#1E1B2E', surface: '#2A2438' },
}

export function AppearanceSettings() {
  const { resolvedTheme } = useTheme(modeKey)
  const {
    activePalettes,
    customPalettes,
    saveCustomPalette,
    setPalette,
    activateCustomPalette,
  } = useThemePalette(paletteKey)

  function selectPalette(value: string) {
    if (value === 'custom') {
      activateCustomPalette(resolvedTheme)
      return
    }
    const palette = THEME_PALETTES.find((candidate) => candidate === value)
    if (palette) setPalette(resolvedTheme, palette)
  }

  function saveCustom() {
    const result = saveCustomPalette(resolvedTheme, customColors[resolvedTheme])
    if (!result.ok) {
      console.error(result.issues)
    }
  }

  return (
    <div>
      <ThemeToggle storageKey={modeKey} />
      <label>
        {resolvedTheme === 'light' ? '浅色配色' : '深色配色'}
        <select
          value={activePalettes[resolvedTheme]}
          onChange={(event) => selectPalette(event.currentTarget.value)}
        >
          {THEME_PALETTES.map((id) => (
            <option key={id} value={id}>{labels[id]}</option>
          ))}
          {customPalettes[resolvedTheme] && <option value="custom">自定义</option>}
        </select>
      </label>
      <button type="button" onClick={saveCustom}>保存自定义配色</button>
    </div>
  )
}`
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
            默认使用与本站对应的主分支；自定义配色接口需要包含该功能的提交或 tag。
            本地联调可改用 <code className="text-fg">link:</code> 指向仓库 checkout
            （按实际目录调整路径）。
          </p>
          <CodeBlock language="Shell" code={install} />
        </section>

        <section>
          <h2 className="text-xl font-semibold">配置 Vite</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            在 <code className="text-fg">vite.config.ts</code> 中启用 Tailwind 插件，
            让 Vite 直接编译组件库提供的 TypeScript 源码。下面的完整配置针对 Vite 8，其中
            <code className="mx-1 text-fg">themePreloadPlugin</code>
            只用于在应用 JS 前提前恢复主题与配色；只使用组件样式时可以去掉该插件。
            插件会在开发与构建时把
            <code className="mx-1 text-fg">@non/ui/theme/preload</code>
            打包成单个同步经典脚本内联到应用入口前。示例使用独立键
            <code className="mx-1 text-fg">my-app-mode</code> 和
            <code className="mx-1 text-fg">my-app-palettes</code>，修改时同步更新驱动脚本与 Hook 参数。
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
            <code className="mx-1 text-fg">useThemePalette</code> 为浅色和深色分别选择内置预设或保存自定义配色。
            <code className="mx-1 text-fg">{'saveCustomPalette(mode, { accent, background, surface })'}</code>
            一次完成校验、保存并启用当前模式的自定义配色；未通过时从
            <code className="mx-1 text-fg">result.issues</code> 读取字段和原因，
            <code className="mx-1 text-fg">result.persisted</code> 为 false 表示仅当前页生效。
          </p>
          <CodeBlock language="TSX" code={appearance} />
        </section>

        <section>
          <h2 className="text-xl font-semibold">恢复首屏主题与配色</h2>
          <p className="mt-2 mb-4 text-sm text-fg-muted">
            上面的 <code className="text-fg">themePreloadPlugin</code> 会在开发和构建时调用
            <code className="mx-1 text-fg">{'vite.build({ configFile: false, write: false })'}</code>，
            通过 <code className="text-fg">rolldownOptions</code> 指定单入口与 IIFE 输出，
            把 <code className="text-fg">@non/ui/theme/preload</code> 的
            <code className="mx-1 text-fg">applyStoredTheme</code> 与
            <code className="mx-1 text-fg">applyStoredPalettes</code>
            打包成单个 IIFE 经典脚本，内联在 <code className="text-fg">&lt;head&gt;</code> 中应用模块之前。
            页面无需等待应用 JS 即可恢复明暗类名、两种模式的内置预设和已启用的自定义配色；
            开发时每次 HTML 请求重新打包，生产构建只打包一次。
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
