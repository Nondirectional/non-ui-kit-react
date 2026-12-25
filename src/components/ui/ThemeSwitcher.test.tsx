import { fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ThemeSwitcher } from './ThemeSwitcher'
import { ThemeToggle } from './ThemeToggle'

function openMenu() {
  const trigger = screen.getByRole('button', { name: /^主题：|^Theme：/ })
  fireEvent.keyDown(trigger, { key: 'Enter' })
  return screen.findByRole('menu')
}

describe('ThemeSwitcher 外观与配色', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  it('切换外观与配色独立保存，保留另一模式并同步 ThemeToggle', async () => {
    const modeKey = 'theme-switcher-mode'
    const paletteKey = 'theme-switcher-palette'
    localStorage.setItem(modeKey, 'light')
    localStorage.setItem(paletteKey, JSON.stringify({ light: 'ocean', dark: 'pine' }))
    render(<><ThemeSwitcher storageKey={modeKey} paletteStorageKey={paletteKey} />
      <ThemeToggle storageKey={modeKey} labels={{ theme: '循环' }} /></>)

    expect(screen.getByRole('button', { name: '主题：浅色 · 海蓝' })).toBeVisible()
    let menu = await openMenu()
    expect(within(menu).getByRole('menuitemradio', { name: '浅色' })).toHaveAttribute('aria-checked', 'true')
    expect(within(menu).getByRole('menuitemradio', { name: '海蓝' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '深色' }))
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem(modeKey)).toBe('dark')
    expect(screen.getByRole('button', { name: '主题：深色 · 松绿' })).toBeVisible()
    expect(screen.getByRole('button', { name: /^循环：深色/ })).toBeVisible()

    menu = await openMenu()
    expect(within(menu).getByRole('group', { name: '深色配色' })).toBeVisible()
    expect(within(menu).getByRole('menuitemradio', { name: '松绿' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '暖橙' }))
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(JSON.parse(localStorage.getItem(paletteKey)!)).toEqual({ light: 'ocean', dark: 'amber' })
    expect(document.documentElement.dataset.paletteDark).toBe('amber')
    expect(document.documentElement.dataset.paletteLight).toBe('ocean')
    menu = await openMenu()
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '跟随系统' }))
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(localStorage.getItem(modeKey)).toBe('system')
    expect(JSON.parse(localStorage.getItem(paletteKey)!)).toEqual({ light: 'ocean', dark: 'amber' })
  })

  it('已保存自定义配色可恢复，色板渲染三段，支持 compact 和 i18n', async () => {
    const modeKey = 'theme-switcher-custom-mode'
    const paletteKey = 'theme-switcher-custom-palette'
    localStorage.setItem(modeKey, 'light')
    const colors = { accent: '#6B21A8', background: '#F8F1FE', surface: '#FFFFFF' }
    localStorage.setItem(paletteKey, JSON.stringify({ light: 'default', dark: 'pine', custom: { light: { active: false, colors } } }))
    render(<ThemeSwitcher storageKey={modeKey} paletteStorageKey={paletteKey} compact labels={{ theme: 'Theme', custom: 'Custom' }} />)
    const menu = await openMenu()
    const option = within(menu).getByRole('menuitemradio', { name: 'Custom' })
    const preview = option.querySelector('[data-theme-preview="custom"]')!
    expect(preview.children).toHaveLength(3)
    expect(preview).toHaveAttribute('data-preview-mode', 'light')
    fireEvent.click(option)
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Theme：浅色 · Custom' })).toBeVisible()
    expect(document.documentElement.dataset.paletteLight).toBe('custom')
    expect(JSON.parse(localStorage.getItem(paletteKey)!).custom.light.active).toBe(true)
  })

  it('键盘移动焦点不改动存储，Esc 关闭后焦点回到入口', async () => {
    const modeKey = 'theme-switcher-keyboard-mode'
    const paletteKey = 'theme-switcher-keyboard-palette'
    localStorage.setItem(modeKey, 'light')
    localStorage.setItem(paletteKey, JSON.stringify({ light: 'default', dark: 'default' }))
    render(<ThemeSwitcher storageKey={modeKey} paletteStorageKey={paletteKey} />)
    const trigger = screen.getByRole('button', { name: /^主题：/ })
    trigger.focus()
    const menu = await openMenu()
    const light = within(menu).getByRole('menuitemradio', { name: '浅色' })
    light.focus()
    fireEvent.keyDown(light, { key: 'ArrowDown' })
    expect(localStorage.getItem(modeKey)).toBe('light')
    expect(JSON.parse(localStorage.getItem(paletteKey)!)).toEqual({ light: 'default', dark: 'default' })
    fireEvent.keyDown(menu, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
