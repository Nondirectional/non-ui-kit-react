import { useEffect, useRef, useState } from 'react'
import { Button, ThemeToggle } from '@non/ui'
import { CodeBlock } from './CodeBlock'
import { componentHref, componentPages, groups } from './components'
import { GettingStarted } from './GettingStarted'

const gettingStartedHref = '#/'

function readRoute() {
  return window.location.hash || gettingStartedHref
}

export default function App() {
  const [route, setRoute] = useState(readRoute)
  const [navOpen, setNavOpen] = useState(false)
  const navToggle = useRef<HTMLButtonElement>(null)
  const page = componentPages.find(({ slug }) => componentHref(slug) === route)
  const isStart = route === gettingStartedHref

  function closeNavigation() {
    if (navOpen) {
      setNavOpen(false)
      navToggle.current?.focus()
    }
  }

  useEffect(() => {
    function onHashChange() {
      setRoute(readRoute())
      setNavOpen(false)
      window.scrollTo(0, 0)
      document.getElementById('docs-main')?.focus({ preventScroll: true })
    }

    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const title = page?.title ?? (isStart ? '快速开始' : '页面未找到')
    document.title = `${title} · @non/ui`
  }, [page, isStart])

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex h-15 max-w-288 items-center justify-between gap-3 px-5 sm:px-8">
          <a className="inline-flex items-center gap-2.5 font-mono text-sm font-semibold" href={gettingStartedHref} onClick={closeNavigation}>
            <span className="grid size-7 place-items-center rounded-sm bg-accent font-sans text-sm font-bold text-accent-fg" aria-hidden="true">N</span>
            @non/ui
          </a>
          <div className="flex items-center gap-2">
            <div className="md:hidden">
              <Button
                ref={navToggle}
                type="button"
                variant="ghost"
                size="sm"
                aria-controls="docs-navigation"
                aria-expanded={navOpen}
                onClick={() => setNavOpen(!navOpen)}
              >
                {navOpen ? '收起目录' : '目录'}
              </Button>
            </div>
            <a className="docs-text-link hidden text-sm sm:inline" href="https://github.com/Nondirectional/non-ui-kit-react">
              GitHub
            </a>
            <ThemeToggle storageKey="non-ui-docs-theme" />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-288 md:grid md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav
          id="docs-navigation"
          aria-label="文档目录"
          className={`${navOpen ? 'block' : 'hidden'} docs-nav border-b border-border px-5 py-5 md:sticky md:top-15 md:block md:max-h-[calc(100dvh-3.75rem)] md:self-start md:overflow-y-auto md:border-b-0 md:px-5 md:pt-10`}
        >
          <a href={gettingStartedHref} aria-current={isStart ? 'page' : undefined} onClick={closeNavigation}>
            快速开始
          </a>
          {groups.map(({ title, pages }) => (
            <section className="mt-6" key={title} aria-label={title}>
              <h2 className="mb-1 px-3 text-xs font-medium text-fg-muted">{title}</h2>
              <ul>
                {pages.map(({ slug, title: name }) => (
                  <li key={slug}>
                    <a
                      href={componentHref(slug)}
                      aria-current={page?.slug === slug ? 'page' : undefined}
                      onClick={closeNavigation}
                    >
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <main id="docs-main" tabIndex={-1} className="min-w-0 px-5 pt-8 pb-18 outline-none sm:px-8 md:min-h-[calc(100dvh-3.75rem)] md:border-l md:border-border md:pt-12">
          {page ? (
            <article key={page.slug}>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{page.title}</h1>
              <p className="mt-3 text-base leading-7 text-fg-muted">{page.description}</p>

              <section className="mt-8" aria-labelledby="preview-heading">
                <h2 id="preview-heading" className="mb-3 text-lg font-semibold">交互预览</h2>
                <div className="docs-preview">
                  <page.Demo />
                </div>
              </section>

              <section className="mt-8" aria-labelledby="source-heading">
                <h2 id="source-heading" className="mb-3 text-lg font-semibold">示例代码</h2>
                <CodeBlock language="TSX" code={page.source} />
              </section>
            </article>
          ) : isStart ? (
            <GettingStarted />
          ) : (
            <>
              <h1 className="text-4xl font-semibold">页面未找到</h1>
              <a className="docs-text-link mt-4 inline-block" href={gettingStartedHref}>返回快速开始</a>
            </>
          )}
        </main>
      </div>
    </>
  )
}
