import { describe, expect, it } from 'vitest'
import { safeHref } from './url'

describe('safeHref', () => {
  it('放行 http / https / mailto 绝对链接', () => {
    expect(safeHref('https://example.com/docs?q=1#top')).toBe('https://example.com/docs?q=1#top')
    expect(safeHref('http://example.com')).toBe('http://example.com')
    expect(safeHref('mailto:team@example.com')).toBe('mailto:team@example.com')
  })

  it('放行站内相对路径与网络路径引用', () => {
    for (const href of ['/docs/1', '#cite-2', '?q=1', './a.md', '../b', '//cdn.example.com/a']) {
      expect(safeHref(href)).toBe(href)
    }
  })

  it('拦截脚本与数据协议（含大小写混合与前导空白/换行）', () => {
    for (const href of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      '  javascript:alert(1)',
      '\njavascript:alert(1)',
      '\tJavaScript:alert(1)',
      'java\nscript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
    ]) {
      expect(safeHref(href), `应拦截: ${JSON.stringify(href)}`).toBeUndefined()
    }
  })

  it('拦截空串、缺失值与无协议裸串', () => {
    expect(safeHref('')).toBeUndefined()
    expect(safeHref('   ')).toBeUndefined()
    expect(safeHref(undefined)).toBeUndefined()
    expect(safeHref(null)).toBeUndefined()
    expect(safeHref('example.com/docs')).toBeUndefined()
  })

  it('trim 合法链接两端空白后返回原串', () => {
    expect(safeHref('  https://example.com/a  ')).toBe('https://example.com/a')
    expect(safeHref(' /docs/1 ')).toBe('/docs/1')
  })
})
