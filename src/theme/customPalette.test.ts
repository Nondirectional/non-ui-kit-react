import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CUSTOM_PALETTES,
  resolveCustomPalette,
  type CustomPaletteColors,
  type ThemePaletteMode,
} from './customPalette'

const EXPECTED_TOKENS = [
  '--bg',
  '--sidebar',
  '--surface',
  '--surface-hover',
  '--border',
  '--border-strong',
  '--fg',
  '--fg-muted',
  '--fg-subtle',
  '--accent',
  '--accent-fg',
  '--accent-soft',
  '--focus',
] as const

const TEXT_TOKENS = ['--fg', '--fg-muted', '--fg-subtle'] as const
const SURFACE_TOKENS = [
  '--bg',
  '--surface',
  '--sidebar',
  '--surface-hover',
  '--accent-soft',
] as const
const PRESERVED_SEMANTIC_TOKENS = [
  '--danger',
  '--danger-fg',
  '--danger-soft',
  '--success',
  '--success-soft',
  '--warning',
  '--warning-soft',
  '--code-bg',
  '--code-fg',
  '--overlay',
] as const
const BRIGHTNESS_FACTORS = [1, 1.1, 0.93] as const

function parseHex(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ]
}

function toHex(channels: readonly number[]): string {
  return `#${channels
    .map((channel) =>
      Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'),
    )
    .join('')
    .toUpperCase()}`
}

function withBrightness(hex: string, factor: number): string {
  return toHex(parseHex(hex).map((channel) => channel * factor))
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
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  )
}

function resolveValid(mode: ThemePaletteMode, colors: CustomPaletteColors) {
  const result = resolveCustomPalette(mode, colors)
  expect(result.ok).toBe(true)
  if (!result.ok) throw new Error('预期配色通过校验')
  return result
}

function expectAccessiblePalette(result: ReturnType<typeof resolveValid>): void {
  const tokens = result.tokens

  expect(Object.keys(result.colors)).toEqual(['accent', 'background', 'surface'])
  expect(Object.keys(tokens)).toEqual([...EXPECTED_TOKENS])
  for (const token of EXPECTED_TOKENS) {
    expect(tokens[token]).toMatch(/^#[0-9A-F]{6}$/)
  }

  expect(tokens['--accent']).toBe(result.colors.accent)
  expect(tokens['--bg']).toBe(result.colors.background)
  expect(tokens['--surface']).toBe(result.colors.surface)

  for (const textToken of TEXT_TOKENS) {
    for (const surfaceToken of SURFACE_TOKENS) {
      expect(
        contrastRatio(tokens[textToken], tokens[surfaceToken]),
        `${textToken} 在 ${surfaceToken} 上应达到 4.5:1`,
      ).toBeGreaterThanOrEqual(4.5)
    }
  }

  for (const surfaceToken of SURFACE_TOKENS) {
    expect(
      contrastRatio(tokens['--accent'], tokens[surfaceToken]),
      `主色文字在 ${surfaceToken} 上应达到 4.5:1`,
    ).toBeGreaterThanOrEqual(4.5)
  }

  expect(contrastRatio(tokens['--accent'], tokens['--surface'])).toBeGreaterThanOrEqual(3)
  expect(contrastRatio(tokens['--accent'], tokens['--bg'])).toBeGreaterThanOrEqual(3)

  for (const factor of BRIGHTNESS_FACTORS) {
    const buttonText = withBrightness(tokens['--accent-fg'], factor)
    const buttonBackground = withBrightness(tokens['--accent'], factor)
    expect(
      contrastRatio(buttonText, buttonBackground),
      `按钮在亮度 ${factor} 下应达到 4.5:1`,
    ).toBeGreaterThanOrEqual(4.5)
  }

  for (const surfaceToken of SURFACE_TOKENS) {
    expect(
      contrastRatio(tokens['--focus'], tokens[surfaceToken]),
      `焦点环在 ${surfaceToken} 上应达到 3:1`,
    ).toBeGreaterThanOrEqual(3)
  }
}

describe('resolveCustomPalette', () => {
  it('默认浅色与深色输入与 tokens.css 默认色值一致并通过校验', () => {
    expect(DEFAULT_CUSTOM_PALETTES).toEqual({
      light: { accent: '#863BFF', background: '#F9FAFB', surface: '#FFFFFF' },
      dark: { accent: '#A06FFF', background: '#0A0B0D', surface: '#101114' },
    })

    for (const mode of ['light', 'dark'] as const) {
      const result = resolveValid(mode, DEFAULT_CUSTOM_PALETTES[mode])
      expect(result.colors).toEqual(DEFAULT_CUSTOM_PALETTES[mode])
      expectAccessiblePalette(result)
    }
  })

  it('典型紫色与松绿组合通过校验并保留归一化输入色', () => {
    const purpleColors: CustomPaletteColors = {
      accent: '#6B21A8',
      background: '#F8F1FE',
      surface: '#FFFFFF',
    }
    const purple = resolveValid('light', purpleColors)
    expect(purple.colors).toEqual(purpleColors)
    expectAccessiblePalette(purple)

    const greenColors: CustomPaletteColors = {
      accent: '#5FD7A3',
      background: '#071310',
      surface: '#0C1E19',
    }
    const green = resolveValid('dark', greenColors)
    expect(green.colors).toEqual(greenColors)
    expectAccessiblePalette(green)
  })

  it('文字层级保持正文强于弱化文字，弱化文字不弱于辅助文字', () => {
    const cases: readonly [ThemePaletteMode, CustomPaletteColors][] = [
      [
        'light',
        { accent: '#6B21A8', background: '#F8F1FE', surface: '#FFFFFF' },
      ],
      [
        'dark',
        { accent: '#5FD7A3', background: '#071310', surface: '#0C1E19' },
      ],
    ]

    for (const [mode, colors] of cases) {
      const { tokens } = resolveValid(mode, colors)
      const surface = tokens['--surface']
      const body = contrastRatio(tokens['--fg'], surface)
      const muted = contrastRatio(tokens['--fg-muted'], surface)
      const subtle = contrastRatio(tokens['--fg-subtle'], surface)
      expect(body).toBeGreaterThan(muted)
      expect(muted).toBeGreaterThanOrEqual(subtle)
    }
  })

  it('四套内置预设的八个输入组合均能生成可访问配色', () => {
    const presets: readonly [ThemePaletteMode, CustomPaletteColors][] = [
      ['light', { accent: '#863BFF', background: '#F9FAFB', surface: '#FFFFFF' }],
      ['dark', { accent: '#A06FFF', background: '#0A0B0D', surface: '#101114' }],
      ['light', { accent: '#0F5CAD', background: '#F2F7FC', surface: '#FBFDFF' }],
      ['dark', { accent: '#5CB8FF', background: '#07111B', surface: '#0C1A29' }],
      ['light', { accent: '#0E6B52', background: '#F1F7F3', surface: '#FBFDFB' }],
      ['dark', { accent: '#5FD7A3', background: '#071310', surface: '#0C1E19' }],
      ['light', { accent: '#AD4408', background: '#FBF5ED', surface: '#FFFDF9' }],
      ['dark', { accent: '#FFB55C', background: '#160F08', surface: '#21170D' }],
    ]

    for (const [mode, colors] of presets) {
      expectAccessiblePalette(resolveValid(mode, colors))
    }
  })

  it('纯黑与纯白极值组合通过并选择反色主按钮文字', () => {
    const light = resolveValid('light', {
      accent: '#000000',
      background: '#FFFFFF',
      surface: '#FFFFFF',
    })
    expect(light.tokens['--accent-fg']).toBe('#FFFFFF')
    expectAccessiblePalette(light)

    const dark = resolveValid('dark', {
      accent: '#FFFFFF',
      background: '#000000',
      surface: '#000000',
    })
    expect(dark.tokens['--accent-fg']).toBe('#000000')
    expectAccessiblePalette(dark)

    const saturatedDark = resolveValid('dark', {
      accent: '#FFFF00',
      background: '#000000',
      surface: '#111111',
    })
    expect(saturatedDark.tokens['--accent-fg']).toBe('#000000')
    expectAccessiblePalette(saturatedDark)
  })

  it('深色主色在中等背景上收窄 hover 与 sidebar 着色以保持正文和主色可读', () => {
    const colors: CustomPaletteColors = {
      accent: '#FFFFFF',
      background: '#767676',
      surface: '#767676',
    }

    const result = resolveValid('dark', colors)

    expect(result.colors).toEqual(colors)
    expect(result.tokens['--sidebar']).toBe('#767676')
    expect(result.tokens['--surface-hover']).toBe('#767676')
    expect(
      contrastRatio(result.tokens['--accent'], result.tokens['--sidebar']),
    ).toBeGreaterThanOrEqual(4.5)
    expect(
      contrastRatio(result.tokens['--accent'], result.tokens['--surface-hover']),
    ).toBeGreaterThanOrEqual(4.5)
    expect(
      contrastRatio(result.tokens['--accent'], result.tokens['--accent-soft']),
    ).toBeGreaterThanOrEqual(4.5)
    expect(
      contrastRatio(result.tokens['--fg'], result.tokens['--surface-hover']),
    ).toBeGreaterThanOrEqual(4.5)
    expectAccessiblePalette(result)
  })

  it('浅色主色在中灰卡片背景上保留略有着色的可读 hover', () => {
    const colors: CustomPaletteColors = {
      accent: '#000000',
      background: '#FFFFFF',
      surface: '#777777',
    }

    const result = resolveValid('light', colors)

    expect(result.colors).toEqual(colors)
    expect(result.tokens['--surface-hover']).not.toBe(result.tokens['--surface'])
    expect(
      contrastRatio(result.tokens['--fg'], result.tokens['--surface-hover']),
    ).toBeGreaterThanOrEqual(4.5)
    expect(
      contrastRatio(result.tokens['--accent'], result.tokens['--surface-hover']),
    ).toBeGreaterThanOrEqual(4.5)
    expectAccessiblePalette(result)
  })

  it('接受首尾空白与大小写差异并归一化为大写 HEX', () => {
    const input = Object.freeze({
      accent: ' #6b21a8 ',
      background: ' #f8f1fe',
      surface: '#ffffff ',
    })

    const result = resolveValid('light', input)

    expect(result.colors).toEqual({
      accent: '#6B21A8',
      background: '#F8F1FE',
      surface: '#FFFFFF',
    })
    expectAccessiblePalette(result)
  })

  it('非法色号按字段返回格式问题且不返回令牌', () => {
    const invalidValues = [
      '',
      '6B21A8',
      '#FFF',
      '#1234567',
      '#GGGGGG',
      'rgb(0, 0, 0)',
      '#12345Z',
    ]

    for (const invalid of invalidValues) {
      for (const field of ['accent', 'background', 'surface'] as const) {
        const result = resolveCustomPalette('light', {
          ...DEFAULT_CUSTOM_PALETTES.light,
          [field]: invalid,
        })
        expect(result.ok).toBe(false)
        if (!result.ok) {
          expect(result.issues).toHaveLength(1)
          expect(result.issues[0].fields).toEqual([field])
          expect(result.issues[0].message).toContain('#RRGGBB')
        }
      }
    }

    const multiple = resolveCustomPalette('light', {
      accent: '#FFF',
      background: '#GGGGGG',
      surface: '#1234567',
    })
    expect(multiple.ok).toBe(false)
    if (!multiple.ok) {
      expect(multiple.issues.map((issue) => issue.fields)).toEqual([
        ['accent'],
        ['background'],
        ['surface'],
      ])
    }
  })

  it('页面背景与卡片背景明暗冲突时定位 background 与 surface', () => {
    const result = resolveCustomPalette('light', {
      accent: '#6B21A8',
      background: '#FFFFFF',
      surface: '#000000',
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues).toHaveLength(1)
      expect(result.issues[0].fields).toEqual(['background', 'surface'])
      expect(result.issues[0].message).toContain('4.5:1')
    }
  })

  it('主色作为文字只在卡片上对比不足时定位 accent 与 surface', () => {
    const result = resolveCustomPalette('dark', {
      accent: '#808080',
      background: '#000000',
      surface: '#303030',
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      const textIssue = result.issues.find((issue) => issue.message.includes('主色作为文字'))
      expect(textIssue?.fields).toEqual(['accent', 'surface'])
      expect(textIssue?.message).toContain('卡片背景')
      expect(textIssue?.message).not.toContain('页面背景')
    }
  })

  it('主色作为文字只在页面背景上对比不足时定位 accent 与 background', () => {
    const result = resolveCustomPalette('light', {
      accent: '#333333',
      background: '#777777',
      surface: '#FFFFFF',
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues).toHaveLength(1)
      expect(result.issues[0].fields).toEqual(['accent', 'background'])
      expect(result.issues[0].message).toContain('页面背景')
      expect(result.issues[0].message).not.toContain('卡片背景')
    }
  })

  it('主色文字通过但按钮悬停对比不足时只定位 accent 且不暴露实现系数', () => {
    const result = resolveCustomPalette('light', {
      accent: '#6D6D6D',
      background: '#F5F5F5',
      surface: '#FFFFFF',
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues).toHaveLength(1)
      expect(result.issues[0].fields).toEqual(['accent'])
      expect(result.issues[0].message).toContain('按钮文字')
      expect(result.issues[0].message).not.toMatch(/1\.10|0\.93/)
    }
  })

  it('主色与页面/卡片同色导致文字无对比时拒绝并定位 accent', () => {
    for (const color of ['#000000', '#FFFFFF']) {
      const result = resolveCustomPalette('light', {
        accent: color,
        background: color,
        surface: color,
      })
      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.issues.some((issue) => issue.fields.includes('accent'))).toBe(true)
      }
    }
  })

  it('仅返回配色范围内的固定令牌，不覆盖状态、代码与遮罩令牌', () => {
    const result = resolveValid('light', DEFAULT_CUSTOM_PALETTES.light)

    expect(Object.keys(result.tokens)).toEqual([...EXPECTED_TOKENS])
    for (const preserved of PRESERVED_SEMANTIC_TOKENS) {
      expect(result.tokens).not.toHaveProperty(preserved)
    }
  })

  it('推导结果确定且不修改输入对象', () => {
    const input = Object.freeze({
      accent: '#6b21a8',
      background: '#f8f1fe',
      surface: '#ffffff',
    })

    const first = resolveCustomPalette('light', input)
    const second = resolveCustomPalette('light', input)

    expect(first).toEqual(second)
    expect(first.ok).toBe(true)
  })
})
