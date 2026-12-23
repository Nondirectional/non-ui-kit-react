import { fileURLToPath } from 'node:url'
import { build, defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const docsRoot = fileURLToPath(new URL('.', import.meta.url))
const preloadEntry = 'virtual:non-ui-theme-preload'
const preloadDriver = [
  "import { applyStoredPalettes, applyStoredTheme } from '@non/ui/theme/preload'",
  "applyStoredTheme('non-ui-docs-theme')",
  "applyStoredPalettes('non-ui-docs-palettes')",
].join('\n')

async function bundleThemePreload(mode: 'development' | 'production'): Promise<string> {
  const result = await build({
    configFile: false,
    root: docsRoot,
    mode,
    logLevel: 'silent',
    plugins: [
      {
        name: 'non-ui-theme-preload-driver',
        resolveId(id) {
          return id === preloadEntry ? preloadEntry : null
        },
        load(id) {
          return id === preloadEntry ? preloadDriver : null
        },
      },
    ],
    build: {
      write: false,
      copyPublicDir: false,
      rolldownOptions: {
        input: preloadEntry,
        output: {
          format: 'iife',
          entryFileNames: 'theme-preload.js',
        },
      },
    },
  })

  const outputs = Array.isArray(result) ? result : [result]
  const files = outputs.flatMap((output) => ('output' in output ? output.output : []))
  const [onlyFile] = files
  if (
    files.length !== 1 ||
    onlyFile?.type !== 'chunk' ||
    onlyFile.imports.length > 0 ||
    onlyFile.dynamicImports.length > 0
  ) {
    throw new Error('@non/ui/theme/preload 必须打包为单个自包含的经典脚本')
  }

  return onlyFile.code.replace(/<\/script/gi, '<\\/script')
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
        if (command !== 'build') {
          return [
            {
              tag: 'script',
              children: await bundleThemePreload('development'),
              injectTo: 'head',
            },
          ]
        }

        buildPreload ??= bundleThemePreload('production')
        return [
          {
            tag: 'script',
            children: await buildPreload,
            injectTo: 'head',
          },
        ]
      },
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), themePreloadPlugin()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    exclude: ['@non/ui'],
  },
  server: {
    fs: {
      allow: [fileURLToPath(new URL('..', import.meta.url))],
    },
  },
})
