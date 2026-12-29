/**
 * Markdown 正文 [n] 引用锚点转换的内部纯函数 rehype 工具（不进根入口 barrel）。
 *
 * 只把不在 code / pre / a 子树内的合法 [n]（1 <= n <= citationCount 且无前导零）
 * 替换为 <sup data-citation-index="{n - 1}">[n]</sup>，交由 Markdown 的
 * components.sup 渲染成 InlineCitation。输入 AST 不被修改；未变化的子树复用原引用。
 * 零第三方依赖，本地结构类型避免引入 @types/hast 或 unist-util-visit。
 */

export interface HastNode {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

const SKIP_TAGS = new Set(['code', 'pre', 'a'])

/** 把单个文本节点的合法 [n] 展开为文本/sup 节点序列；无有效命中返回 null */
function expandTextNode(node: HastNode, citationCount: number): HastNode[] | null {
  const value = node.value
  if (typeof value !== 'string') return null

  const pattern = /\[(\d+)\]/g
  const parts: HastNode[] = []
  let lastIndex = 0
  let matched = false
  let match: RegExpExecArray | null

  while ((match = pattern.exec(value)) !== null) {
    const digits = match[1]
    const n = Number(digits)
    if (!Number.isSafeInteger(n) || n < 1 || n > citationCount || String(n) !== digits) {
      continue
    }
    const start = match.index
    if (start > lastIndex) {
      parts.push({ type: 'text', value: value.slice(lastIndex, start) })
    }
    parts.push({
      type: 'element',
      tagName: 'sup',
      properties: { 'data-citation-index': String(n - 1) },
      children: [{ type: 'text', value: match[0] }],
    })
    lastIndex = start + match[0].length
    matched = true
  }

  if (!matched) return null
  if (lastIndex < value.length) {
    parts.push({ type: 'text', value: value.slice(lastIndex) })
  }
  return parts
}

function transformNode(node: HastNode, citationCount: number): HastNode {
  if (node.type === 'element' && node.tagName && SKIP_TAGS.has(node.tagName)) {
    return node
  }
  const children = node.children
  if (!Array.isArray(children) || children.length === 0) {
    return node
  }

  let changed = false
  const nextChildren: HastNode[] = []
  for (const child of children) {
    if (child.type === 'text') {
      const expanded = expandTextNode(child, citationCount)
      if (expanded) {
        changed = true
        nextChildren.push(...expanded)
      } else {
        nextChildren.push(child)
      }
      continue
    }
    const nextChild = transformNode(child, citationCount)
    if (nextChild !== child) changed = true
    nextChildren.push(nextChild)
  }

  return changed ? { ...node, children: nextChildren } : node
}

/**
 * rehype 插件工厂（标准 attacher → transformer 两层签名）：把正文文本节点中的
 * [n]（1 <= n <= citationCount）标记为引用锚点。
 * citationCount <= 0 或非正整数时不做任何处理，原引用返回。
 */
export function rehypeInlineCitations(citationCount: number) {
  const validCount =
    Number.isSafeInteger(citationCount) && citationCount > 0 ? citationCount : 0
  return () => (tree: HastNode): HastNode =>
    validCount > 0 ? transformNode(tree, validCount) : tree
}
