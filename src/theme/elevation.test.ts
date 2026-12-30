const css = (
	import.meta.glob('/src/tokens.css', {
		query: '?raw',
		import: 'default',
		eager: true,
	}) as Record<string, string>
)['/src/tokens.css']

function block(selector: string): string {
	const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
	const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css)
	expect(match, `tokens.css 未找到 ${selector}`).not.toBeNull()
	return match![1]
}

function tokenValue(source: string, name: string): string {
	const match = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(source)
	expect(match, `未定义 ${name}`).not.toBeNull()
	return match![1].replace(/\s+/g, ' ').trim()
}

const ELEVATIONS = ['inset', 'card', 'raised', 'float'] as const

describe('tokens.css 原值保留与新增层次令牌', () => {
	it('默认浅色既有令牌取值全部保持不变', () => {
		const root = block(':root')
		const expected: Record<string, string> = {
			'--bg': '#f9fafb',
			'--sidebar': '#f3f4f6',
			'--surface': '#ffffff',
			'--border': '#e5e7eb',
			'--border-strong': '#d1d5dc',
			'--fg': '#101828',
			'--fg-muted': '#4a5565',
			'--fg-subtle': '#99a1af',
			'--accent': '#863bff',
			'--accent-fg': '#ffffff',
			'--danger': '#e7000b',
			'--success': '#009966',
			'--warning': '#e17100',
			'--overlay': 'rgba(0, 0, 0, 0.3)',
		}
		for (const [name, value] of Object.entries(expected)) {
			expect(tokenValue(root, name), name).toBe(value)
		}
		const theme = block('@theme inline')
		expect(tokenValue(theme, '--radius-sm')).toBe('6px')
		expect(tokenValue(theme, '--radius-md')).toBe('8px')
		expect(tokenValue(theme, '--radius-lg')).toBe('12px')
	})

	it('暗色既有令牌取值全部保持不变', () => {
		const dark = block('.dark')
		const expected: Record<string, string> = {
			'--bg': '#0a0b0d',
			'--sidebar': '#0d0e11',
			'--surface': '#101114',
			'--border': 'rgba(255, 255, 255, 0.07)',
			'--border-strong': 'rgba(255, 255, 255, 0.12)',
			'--fg': '#e8eaec',
			'--fg-muted': '#9da1a8',
			'--fg-subtle': '#62666e',
			'--accent': '#a06fff',
			'--overlay': 'rgba(0, 0, 0, 0.6)',
		}
		for (const [name, value] of Object.entries(expected)) {
			expect(tokenValue(dark, name), name).toBe(value)
		}
	})

	it('四档投影在明暗两套与 @theme inline 中成对定义', () => {
		const root = block(':root')
		const dark = block('.dark')
		const theme = block('@theme inline')
		for (const level of ELEVATIONS) {
			expect(tokenValue(root, `--elevation-${level}`)).toContain('rgba')
			expect(tokenValue(dark, `--elevation-${level}`)).toContain('rgba')
			expect(tokenValue(theme, `--shadow-${level}`)).toBe(`var(--elevation-${level})`)
		}
	})
})
