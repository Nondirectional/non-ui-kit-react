import { describe, expect, it } from 'vitest'
import { rehypeInlineCitations } from './markdownCitations'
import type { HastNode } from './markdownCitations'

function text(value: string): HastNode {
  return { type: 'text', value }
}

function el(tagName: string, children: HastNode[]): HastNode {
  return { type: 'element', tagName, properties: {}, children }
}

function root(children: HastNode[]): HastNode {
  return { type: 'root', children }
}

function textOf(node: HastNode): string {
  if (node.type === 'text') return node.value ?? ''
  return (node.children ?? []).map(textOf).join('')
}

function supIndexes(node: HastNode): string[] {
  const out: string[] = []
  const walk = (n: HastNode) => {
    if (n.type === 'element' && n.tagName === 'sup') {
      out.push(String(n.properties?.['data-citation-index']))
    }
    for (const child of n.children ?? []) walk(child)
  }
  walk(node)
  return out
}

function deepFreeze(node: HastNode): void {
  if (node.children) {
    for (const child of node.children) deepFreeze(child)
    Object.freeze(node.children)
  }
  if (node.properties) Object.freeze(node.properties)
  Object.freeze(node)
}

function runPlugin(tree: HastNode, citationCount: number): HastNode {
  return rehypeInlineCitations(citationCount)()(tree)
}

describe('rehypeInlineCitations', () => {
  it('把同一文本节点内的多个合法 [n] 拆成 sup 锚点（1 基 → 0 基 data-citation-index），保留原样文本', () => {
    const input = root([text('结论见[1]与[2]。')])
    const output = runPlugin(input, 2)

    expect(textOf(output)).toBe('结论见[1]与[2]。')
    expect(output).toEqual(
      {
        type: 'root',
        children: [
          text('结论见'),
          {
            type: 'element',
            tagName: 'sup',
            properties: { 'data-citation-index': '0' },
            children: [text('[1]')],
          },
          text('与'),
          {
            type: 'element',
            tagName: 'sup',
            properties: { 'data-citation-index': '1' },
            children: [text('[2]')],
          },
          text('。'),
        ],
      },
    )
  })

  it('边界序号原样保留：0、前导零、负数分隔、越界、超大数、小数、半截、非数字', () => {
    const source = '[0] [01] [3] [99] [1 [a] [1.5] [99999999999999999999] [-1] 正文[2]尾'
    const input = root([text(source)])
    const output = runPlugin(input, 2)

    expect(textOf(output)).toBe(source)
    expect(supIndexes(output)).toEqual(['1'])
  })

  it('citationCount 为 0 或负数/非整数时原引用返回', () => {
    for (const count of [0, -1, 1.5, Number.NaN]) {
      const input = root([text('引用[1]')])
      expect(runPlugin(input, count)).toBe(input)
    }
  })

  it('跳过 code / pre / a 子树，其余元素子树正常转换且未命中子树复用原引用', () => {
    const code = el('code', [text('inline [1]')])
    const preInner = el('code', [text('block [1]')])
    const pre = el('pre', [preInner])
    const link = el('a', [text('查看 [1]'), el('span', [text('[2]')])])
    link.properties = { href: 'https://example.com' }
    const plainSpan = el('span', [text('没有锚点')])
    const target = el('p', [text('正文[1]和[2]')])
    const tree = root([code, pre, link, plainSpan, target])

    const output = runPlugin(tree, 2)
    const outChildren = output.children!
    expect(outChildren[0]).toBe(code)
    expect(outChildren[1]).toBe(pre)
    expect(outChildren[2]).toBe(link)
    expect(outChildren[3]).toBe(plainSpan)
    expect(textOf(outChildren[2])).toBe('查看 [1][2]')
    expect(supIndexes(output)).toEqual(['0', '1'])
    expect(supIndexes(outChildren[4])).toEqual(['0', '1'])
  })

  it('纯函数不修改输入 AST（深度冻结输入仍正常返回，原节点引用不被改写）', () => {
    const leaf = text('前[1]中[9]后[2]')
    const paragraph = el('p', [leaf])
    const input = root([paragraph])
    deepFreeze(input)

    const output = runPlugin(input, 2)
    expect(output).not.toBe(input)
    expect(output.children![0]).not.toBe(paragraph)
    expect(paragraph.children![0]).toBe(leaf)
    expect(textOf(output)).toBe('前[1]中[9]后[2]')
    expect(supIndexes(output)).toEqual(['0', '1'])
  })

  it('无有效命中时整棵树复用原引用', () => {
    const input = root([el('p', [text('只有 [0] 与 [3]')])])
    expect(runPlugin(input, 2)).toBe(input)
  })
})
