/**
 * Sources / InlineCitation 共享的来源元数据内部工具（不进根入口 barrel）。
 * 与 Sources.tsx 原私有实现保持一致：域名仅取自合法 http(s) URL 并去 www.，
 * 外链新窗口判定仅命中 http(s) 与 //host 协议相对链接。
 */

/** 仅从合法 http(s) 链接提取域名，去掉 www. 前缀 */
export function domainFromHref(href: string | undefined): string | undefined {
  if (!href) return undefined
  try {
    const parsed = new URL(href)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined
    return parsed.hostname.replace(/^www\./, '') || undefined
  } catch {
    return undefined
  }
}

/** 外链（http/https 与 //host）才在新窗口打开，站内相对路径与 mailto 保持当前导航 */
export function isExternalHttp(href: string): boolean {
  return /^(?:https?:)?\/\//i.test(href)
}
