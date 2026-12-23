export type ThemePaletteMode = 'light' | 'dark'

export interface CustomPaletteColors {
  readonly accent: string
  readonly background: string
  readonly surface: string
}

export const DEFAULT_CUSTOM_PALETTES: Readonly<Record<ThemePaletteMode, CustomPaletteColors>> = {
  light: { accent: '#863BFF', background: '#F9FAFB', surface: '#FFFFFF' },
  dark: { accent: '#A06FFF', background: '#0A0B0D', surface: '#101114' },
}

type CustomPaletteField = keyof CustomPaletteColors
type Rgb = readonly [number, number, number]

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/
const BLACK = '#000000'
const WHITE = '#FFFFFF'

// WCAG AA 文字门槛；焦点环按非文本对比度要求校验。
// 主色作为输入焦点边框（3:1）被其作为文字的 4.5:1 检查严格覆盖。
const TEXT_CONTRAST = 4.5
const BUTTON_CONTRAST = 4.5
const FOCUS_CONTRAST = 3

const BUTTON_BRIGHTNESS_FACTORS = [1, 1.1, 0.93] as const

function createBlendLadder(maxPercent: number, stepPercent = 1): readonly number[] {
  const steps = Math.floor(maxPercent / stepPercent)
  return Array.from(
    { length: steps + 1 },
    (_, index) => (maxPercent - index * stepPercent) / 100,
  )
}

// 各模式优先采用明显但克制的着色；当正文或主色对比不足时逐级收窄直至不混色。
const SIDEBAR_RATIOS: Readonly<Record<ThemePaletteMode, readonly number[]>> = {
  light: createBlendLadder(6),
  dark: createBlendLadder(5),
}

const SURFACE_HOVER_RATIOS: Readonly<Record<ThemePaletteMode, readonly number[]>> = {
  light: createBlendLadder(6),
  dark: createBlendLadder(8),
}

const ACCENT_SOFT_RATIOS: Readonly<Record<ThemePaletteMode, readonly number[]>> = {
  light: createBlendLadder(12, 2),
  dark: createBlendLadder(14, 2),
}

function normalizeHex(value: string): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return HEX_PATTERN.test(trimmed) ? trimmed.toUpperCase() : null
}

function parseHex(hex: string): Rgb {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
}

function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((channel) => {
      const clamped = Math.max(0, Math.min(255, Math.round(channel)))
      return clamped.toString(16).padStart(2, '0')
    })
    .join('')
    .toUpperCase()}`
}

function mix(from: string, to: string, amount: number): string {
  const fromRgb = parseHex(from)
  const toRgb = parseHex(to)
  return toHex([
    fromRgb[0] + (toRgb[0] - fromRgb[0]) * amount,
    fromRgb[1] + (toRgb[1] - fromRgb[1]) * amount,
    fromRgb[2] + (toRgb[2] - fromRgb[2]) * amount,
  ])
}

function applyBrightness(hex: string, factor: number): string {
  const rgb = parseHex(hex)
  return toHex([rgb[0] * factor, rgb[1] * factor, rgb[2] * factor])
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = parseHex(hex).map((channel) => {
    const normalized = channel / 255
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first)
  const secondLuminance = relativeLuminance(second)
  const lighter = Math.max(firstLuminance, secondLuminance)
  const darker = Math.min(firstLuminance, secondLuminance)
  return (lighter + 0.05) / (darker + 0.05)
}

function minimumContrast(foreground: string, backgrounds: readonly string[]): number {
  return Math.min(...backgrounds.map((background) => contrastRatio(foreground, background)))
}

/**
 * 在 base 与 target 之间寻找最接近 base、且对所有背景达到门槛的颜色。
 * 调用方需保证 target 本身能达到门槛，从而保证搜索有解且结果单调可控。
 */
function ensureContrast(
  base: string,
  target: string,
  backgrounds: readonly string[],
  minContrast: number,
): string | null {
  if (minimumContrast(base, backgrounds) >= minContrast) return base
  if (minimumContrast(target, backgrounds) < minContrast) return null

  let low = 0
  let high = 1
  for (let step = 0; step < 24; step += 1) {
    const middle = (low + high) / 2
    if (minimumContrast(mix(base, target, middle), backgrounds) >= minContrast) {
      high = middle
    } else {
      low = middle
    }
  }

  const result = mix(base, target, high)
  return minimumContrast(result, backgrounds) >= minContrast ? result : target
}

function oppositeExtreme(hex: string): string {
  return hex === BLACK ? WHITE : BLACK
}

function buttonTextWorstContrast(textColor: string, accent: string): number {
  return Math.min(
    ...BUTTON_BRIGHTNESS_FACTORS.map((factor) =>
      contrastRatio(applyBrightness(textColor, factor), applyBrightness(accent, factor)),
    ),
  )
}

/**
 * 从首选比例向零搜索，采用同时保留所有前景可读性的最强着色。
 * 基准色本身不可读时回退到基准色，让后续校验归因到原始输入。
 */
function selectBlend(
  base: string,
  accent: string,
  ratios: readonly number[],
  foregrounds: readonly string[],
): string {
  for (const ratio of ratios) {
    const candidate = mix(base, accent, ratio)
    if (
      foregrounds.every(
        (foreground) => contrastRatio(foreground, candidate) >= TEXT_CONTRAST,
      )
    ) {
      return candidate
    }
  }
  return base
}

function orderedFields(fields: readonly CustomPaletteField[]): CustomPaletteField[] {
  const order: readonly CustomPaletteField[] = ['accent', 'background', 'surface']
  return order.filter((field) => fields.includes(field))
}

export function resolveCustomPalette(
  mode: ThemePaletteMode,
  colors: CustomPaletteColors,
):
  | { readonly ok: true; readonly colors: CustomPaletteColors; readonly tokens: Record<string, string> }
  | {
      readonly ok: false
      readonly issues: readonly {
        readonly fields: readonly CustomPaletteField[]
        readonly message: string
      }[]
    } {
  const fields: readonly CustomPaletteField[] = ['accent', 'background', 'surface']
  const formatIssues = fields.flatMap((field) => {
    const normalized = normalizeHex(colors[field])
    return normalized === null
      ? [{ fields: [field] as const, message: '请输入 #RRGGBB 六位十六进制色号。' }]
      : []
  })
  if (formatIssues.length > 0) return { ok: false, issues: formatIssues }

  const accent = normalizeHex(colors.accent)!
  const background = normalizeHex(colors.background)!
  const surface = normalizeHex(colors.surface)!
  const normalizedColors: CustomPaletteColors = { accent, background, surface }

  const border = mix(surface, accent, mode === 'light' ? 0.16 : 0.18)
  const borderStrong = mix(surface, accent, mode === 'light' ? 0.32 : 0.36)

  const candidates = [BLACK, WHITE].map((anchor) => {
    const foregrounds = [anchor, accent]
    const sidebar = selectBlend(background, accent, SIDEBAR_RATIOS[mode], foregrounds)
    const surfaceHover = selectBlend(
      surface,
      accent,
      SURFACE_HOVER_RATIOS[mode],
      foregrounds,
    )
    const accentSoft = selectBlend(
      surface,
      accent,
      ACCENT_SOFT_RATIOS[mode],
      foregrounds,
    )
    const textSurfaces = [background, surface, sidebar, surfaceHover, accentSoft]
    return {
      anchor,
      sidebar,
      surfaceHover,
      accentSoft,
      textSurfaces,
      bodyContrast: minimumContrast(anchor, textSurfaces),
      accentContrast: minimumContrast(accent, textSurfaces),
    }
  })

  const bodyCandidates = candidates.filter(
    (candidate) => candidate.bodyContrast >= TEXT_CONTRAST,
  )
  if (bodyCandidates.length === 0) {
    return {
      ok: false,
      issues: [
        {
          fields: ['background', 'surface'],
          message: '页面背景与卡片背景无法共用满足 4.5:1 对比度的文字颜色，请缩小两者的明暗差异。',
        },
      ],
    }
  }

  const accentReadableCandidates = bodyCandidates.filter(
    (candidate) => candidate.accentContrast >= TEXT_CONTRAST,
  )
  const anchoredCandidates =
    accentReadableCandidates.length > 0 ? accentReadableCandidates : bodyCandidates
  const preferredAnchor = mode === 'dark' ? WHITE : BLACK
  anchoredCandidates.sort(
    (first, second) =>
      second.bodyContrast - first.bodyContrast ||
      Number(second.anchor === preferredAnchor) - Number(first.anchor === preferredAnchor),
  )
  const { anchor, sidebar, surfaceHover, accentSoft, textSurfaces } =
    anchoredCandidates[0]

  const oppositeAnchor = oppositeExtreme(anchor)
  const fg = ensureContrast(mix(anchor, accent, 0.06), anchor, textSurfaces, TEXT_CONTRAST)!
  const muted = ensureContrast(
    mix(fg, oppositeAnchor, 0.28),
    anchor,
    textSurfaces,
    TEXT_CONTRAST,
  )!
  const subtle = ensureContrast(
    mix(muted, oppositeAnchor, 0.2),
    muted,
    textSurfaces,
    TEXT_CONTRAST,
  )!

  const whiteButtonContrast = buttonTextWorstContrast(WHITE, accent)
  const blackButtonContrast = buttonTextWorstContrast(BLACK, accent)
  const accentFg = whiteButtonContrast >= blackButtonContrast ? WHITE : BLACK
  const buttonContrast = Math.max(whiteButtonContrast, blackButtonContrast)

  const issues: {
    readonly fields: readonly CustomPaletteField[]
    readonly message: string
  }[] = []

  const accentFailsOnBackground =
    contrastRatio(accent, background) < TEXT_CONTRAST ||
    contrastRatio(accent, sidebar) < TEXT_CONTRAST
  const accentFailsOnSurface =
    contrastRatio(accent, surface) < TEXT_CONTRAST ||
    contrastRatio(accent, surfaceHover) < TEXT_CONTRAST ||
    contrastRatio(accent, accentSoft) < TEXT_CONTRAST
  if (accentFailsOnBackground || accentFailsOnSurface) {
    const failedFields: CustomPaletteField[] = ['accent']
    if (accentFailsOnBackground) failedFields.push('background')
    if (accentFailsOnSurface) failedFields.push('surface')
    const message =
      accentFailsOnBackground && accentFailsOnSurface
        ? '主色作为文字时，需与页面背景和卡片背景保持至少 4.5:1 对比度，请调整主色或背景颜色。'
        : accentFailsOnBackground
          ? '主色作为文字在页面背景上对比度不足（至少 4.5:1），请调整主色或页面背景。'
          : '主色作为文字在卡片背景或选中底色上对比度不足（至少 4.5:1），请调整主色或卡片背景。'
    issues.push({
      fields: orderedFields(failedFields),
      message,
    })
  }

  if (buttonContrast < BUTTON_CONTRAST) {
    issues.push({
      fields: ['accent'],
      message:
        '主色上的按钮文字在常态及悬停亮度变化下无法达到 4.5:1 对比度，请选择更深或更浅的主色。',
    })
  }

  const focusSurfaces = [background, surface, sidebar, surfaceHover, accentSoft]
  const focus =
    minimumContrast(accent, focusSurfaces) >= FOCUS_CONTRAST ? accent : fg

  if (issues.length > 0) return { ok: false, issues }

  return {
    ok: true,
    colors: normalizedColors,
    tokens: {
      '--bg': background,
      '--sidebar': sidebar,
      '--surface': surface,
      '--surface-hover': surfaceHover,
      '--border': border,
      '--border-strong': borderStrong,
      '--fg': fg,
      '--fg-muted': muted,
      '--fg-subtle': subtle,
      '--accent': accent,
      '--accent-fg': accentFg,
      '--accent-soft': accentSoft,
      '--focus': focus,
    },
  }
}
