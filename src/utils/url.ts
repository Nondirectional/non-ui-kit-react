/** 允许的绝对链接协议；其余一律视为不安全（如 javascript: / data: / vbscript:） */
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:'])

/** 站内相对路径前缀：/、?、#、./、../（含 //host 网络路径引用） */
const RELATIVE_PREFIX = /^(?:\/|\?|#|\.\/|\.\.\/)/

/**
 * URL 白名单纯函数：仅放行 http: / https: / mailto: 与站内相对路径。
 *
 * 用于模型生成的引用链接、Markdown 自定义链接等不可信来源：
 * - 先 trim 并拒绝含控制字符的串（防前导空白/换行与协议拆分绕过）；
 * - 相对路径直接放行（含 `//host`，浏览器按当前页面 http/https 继承，不产生脚本执行）；
 * - 绝对 URL 用 `new URL()` 解析实际协议，仅命中白名单时返回 trim 后的原串；
 * - 其余情况（含 `javascript:`、`data:`、`vbscript:`、无协议的裸串）返回 `undefined`，
 *   调用方应降级为纯文本，而不是渲染 `<a>`。
 */
export function safeHref(url: string | undefined | null): string | undefined {
  if (typeof url !== 'string') return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return undefined
  if (RELATIVE_PREFIX.test(trimmed)) return trimmed

  try {
    const parsed = new URL(trimmed)
    return ALLOWED_PROTOCOLS.has(parsed.protocol.toLowerCase()) ? trimmed : undefined
  } catch {
    return undefined
  }
}
