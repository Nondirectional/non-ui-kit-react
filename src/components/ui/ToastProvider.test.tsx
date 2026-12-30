import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider, useToast } from './ToastProvider'

/** 探针组件：暴露四级 kind 触发按钮 */
function Probe() {
  const toast = useToast()
  return (
    <>
      <button type="button" onClick={() => toast.error('操作失败，请稍后重试')}>
        fire-error
      </button>
      <button type="button" onClick={() => toast.success('草稿已保存')}>
        fire-success
      </button>
      <button type="button" onClick={() => toast.info('supervisor 已启动')}>
        fire-info
      </button>
      <button type="button" onClick={() => toast.warning('端口已被占用')}>
        fire-warning
      </button>
    </>
  )
}

function renderProbe() {
  return render(
    <ToastProvider>
      <Probe />
    </ToastProvider>,
  )
}

describe('ToastProvider', () => {
  it('error：渲染文案且 role=alert（danger 语义边框）', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-error' }))

    const toast = screen.getByRole('alert')
    expect(toast).toHaveTextContent('操作失败，请稍后重试')
    expect(toast).toHaveClass('border-danger')
  })

  it('Toast 堆叠与卡片分别用 shadow-raised / shadow-card，并保留入场阴影动效', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-error' }))
    const toast = screen.getByRole('alert')
    expect(toast).toHaveClass('shadow-card', 'border-danger')
    expect(toast).not.toHaveClass('shadow-sm')
    const list = toast.closest('.overflow-y-auto')
    expect(list).toHaveClass(
      'shadow-raised',
      'starting:motion-safe:shadow-none',
      'motion-safe:transition-shadow',
    )
    expect(list).not.toHaveClass('shadow-lg')
  })

  it('success：渲染文案且 role=status（success 语义边框）', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-success' }))

    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('草稿已保存')
    expect(toast).toHaveClass('border-success')
  })

  it('info：渲染文案且 role=status（中性描边，过程性反馈）', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-info' }))

    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('supervisor 已启动')
    expect(toast).toHaveClass('border-fg-subtle')
  })

  it('warning：渲染文案且 role=alert（warning 语义边框）', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-warning' }))

    const toast = screen.getByRole('alert')
    expect(toast).toHaveTextContent('端口已被占用')
    expect(toast).toHaveClass('border-warning')
  })

  it('点击条目立即关闭（不等待自动消失）', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-error' }))
    fireEvent.click(screen.getByRole('alert'))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('多条 Toast 顶部居中堆叠展示', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-error' }))
    fireEvent.click(screen.getByRole('button', { name: 'fire-error' }))
    fireEvent.click(screen.getByRole('button', { name: 'fire-success' }))

    expect(screen.getAllByRole('alert')).toHaveLength(2)
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })
})

describe('ToastProvider 自动消失', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('3.5s 后自动消失', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-error' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(3500)
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('每条独立计时：先后两条依次消失', () => {
    renderProbe()
    fireEvent.click(screen.getByRole('button', { name: 'fire-error' }))
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    fireEvent.click(screen.getByRole('button', { name: 'fire-success' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()

    // 第一条到点消失，第二条还剩 2s
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

function setup() {
  let api!: ReturnType<typeof useToast>
  function Capture() {
    api = useToast()
    return null
  }
  const view = render(
    <ToastProvider>
      <Capture />
    </ToastProvider>,
  )
  return { ...view, api, current: () => api }
}

const messages = { loading: '保存中', success: '已保存', error: '保存失败' }
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('Toast 交互', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('五条消息最新在前，折叠后只有首条可操作，手动展开暂停所有计时', () => {
    const { api, current } = setup()
    act(() => {
      const messages = ['1', '2', '3', '4', '5']
      messages.forEach(api.info)
    })
    expect(current()).toBe(api)
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('5')
    expect(screen.getAllByLabelText('关闭消息')).toHaveLength(1)
    advance(500)
    fireEvent.click(screen.getByText('展开 5 条消息'))
    expect(screen.getAllByLabelText('关闭消息')).toHaveLength(5)
    advance(4000)
    fireEvent.click(screen.getByText('收起 5 条消息'))
    advance(2999)
    expect(screen.getAllByRole('status')).toHaveLength(5)
    advance(1)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('页面隐藏、悬停、焦点重叠时，所有原因解除后才继续倒计时', () => {
    const { api } = setup()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    act(() => api.info('同步', { duration: 1000 }))
    advance(300)
    const button = screen.getByLabelText('关闭消息')
    fireEvent.pointerOver(button, { pointerType: 'mouse' })
    advance(1000)
    act(() => button.focus())
    fireEvent.pointerOut(button, { pointerType: 'mouse' })
    advance(1000)
    hidden.mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    act(() => button.blur())
    advance(1000)
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    advance(699)
    expect(screen.getByText('同步')).toBeInTheDocument()
    advance(1)
    expect(screen.queryByText('同步')).toBeNull()
  })

  it('操作只执行一次，关闭本条并保留其他消息', () => {
    const { api } = setup()
    const onClick = vi.fn()
    act(() => {
      api.info('前一条', { duration: Infinity })
      api.success('已移除', { description: '在回收站可恢复', action: { label: '撤销', onClick } })
    })
    expect(screen.getByText('在回收站可恢复')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '撤销' }))
    expect(onClick).toHaveBeenCalledTimes(1)
    advance(10000)
    expect(screen.getByRole('status')).toHaveTextContent('前一条')
    fireEvent.click(screen.getByLabelText('关闭消息'))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('异步成功原位更新，从完成时计时，保留原任务', async () => {
    const { api } = setup()
    let finish!: (value: number) => void
    const task = new Promise<number>((resolve) => {
      finish = resolve
    })
    act(() => {
      expect(api.promise(task, messages)).toBe(task)
    })
    const node = screen.getByRole('status')
    advance(8000)
    expect(node).toHaveTextContent('保存中')
    await act(async () => {
      finish(42)
      expect(await task).toBe(42)
    })
    expect(screen.getByRole('status')).toBe(node)
    expect(node).toHaveTextContent('已保存')
    advance(3500)
    expect(node).not.toBeInTheDocument()
  })

  it('失败提示保留原拒绝原因，提前关闭的任务不再显示', async () => {
    const { api } = setup()
    const reason = new Error('offline')
    await act(async () => {
      await expect(api.promise(Promise.reject(reason), messages)).rejects.toBe(reason)
    })
    expect(screen.getByRole('alert')).toHaveTextContent('保存失败')
    act(() => {
      void api.promise(Promise.resolve(), messages)
    })
    fireEvent.click(screen.getByLabelText('关闭消息'))
    await act(async () => {})
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('卸载清理计时器和页面监听', () => {
    const { api, unmount } = setup()
    const remove = vi.spyOn(document, 'removeEventListener')
    act(() => api.error('失败'))
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
  })

  it('页面隐藏期间新增的消息从页面恢复后开始计时', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    const { api } = setup()
    act(() => api.info('后台完成'))
    advance(5000)
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    advance(3499)
    expect(screen.getByText('后台完成')).toBeInTheDocument()
    advance(1)
    expect(screen.queryByText('后台完成')).toBeNull()
  })
})

describe('Toast 位置与滑动', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const pointer = {
    pointerId: 7,
    isPrimary: true,
    pointerType: 'touch',
    button: 0,
    clientX: 100,
    clientY: 50,
  }

  it('切换六个位置时保留消息、默认位置和剩余时间', () => {
    const view = renderProbe()
    fireEvent.click(screen.getByText('fire-success'))
    const card = screen.getByRole('status')
    const stack = screen.getByRole('region', { name: '消息通知' })
    expect(stack).toHaveAttribute('data-position', 'top-center')
    for (const position of [
      'bottom-left',
      'bottom-center',
      'bottom-right',
      'top-left',
      'top-center',
      'top-right',
    ] as const) {
      advance(500)
      view.rerender(
        <ToastProvider position={position}>
          <Probe />
        </ToastProvider>,
      )
      expect(stack).toHaveAttribute('data-position', position)
      expect(screen.getByRole('status')).toBe(card)
    }
    advance(500)
    expect(card).not.toBeInTheDocument()
  })

  it.each([-45, 45])('横滑 %i px 关闭目标，保留其他消息', (dx) => {
    const { api } = setup()
    act(() => {
      api.warning('保留')
      api.info('滑走')
    })
    const card = screen.getByRole('status')
    fireEvent.pointerDown(card, pointer)
    fireEvent.pointerMove(card, { ...pointer, clientX: 100 + dx })
    expect(card.style.transform).toBe('translateX(' + dx + 'px)')
    fireEvent.pointerUp(card, { ...pointer, clientX: 100 + dx })
    expect(card).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('保留')
  })

  it.each([32, 100])('相同的 16px 位移只在快速甩动时关闭，耗时 %i ms', (elapsed) => {
    const { api } = setup()
    act(() => api.info('速度'))
    const card = screen.getByRole('status')
    const down = new PointerEvent('pointerdown', { ...pointer, bubbles: true })
    const up = new PointerEvent('pointerup', { ...pointer, bubbles: true, clientX: 116 })
    Object.defineProperty(up, 'timeStamp', { value: down.timeStamp + elapsed })
    fireEvent(card, down)
    fireEvent(card, up)
    expect(card.isConnected).toBe(elapsed === 100)
  })

  it('短拖暂停后续计时，忽略合成点击', () => {
    const { api } = setup()
    act(() => api.info('短拖', { duration: 1000 }))
    const card = screen.getByRole('status')
    advance(400)
    fireEvent.pointerDown(card, pointer)
    fireEvent.pointerMove(card, { ...pointer, clientX: 110 })
    advance(3000)
    fireEvent.pointerUp(card, { ...pointer, clientX: 110 })
    fireEvent.click(card)
    expect(card.style.transform).toBe('')
    advance(599)
    expect(card).toBeInTheDocument()
    advance(1)
    expect(card).not.toBeInTheDocument()
  })

  it.each(['pointercancel', 'lostpointercapture', 'vertical'])('%s 取消拖动，轻点仍能关闭', (mode) => {
    const { api } = setup()
    act(() => api.info('保留'))
    const card = screen.getByRole('status')
    const moved = { ...pointer, clientX: 170, clientY: mode === 'vertical' ? 160 : 50 }
    fireEvent.pointerDown(card, pointer)
    fireEvent.pointerMove(card, moved)
    if (mode === 'vertical') fireEvent.pointerUp(card, moved)
    else if (mode === 'pointercancel') fireEvent.pointerCancel(card, moved)
    else fireEvent.lostPointerCapture(card, moved)
    fireEvent.click(card)
    expect(card).toBeInTheDocument()
    expect(card.style.transform).toBe('')
    fireEvent.pointerDown(card, pointer)
    fireEvent.pointerUp(card, pointer)
    fireEvent.click(card)
    expect(card).not.toBeInTheDocument()
  })

  it('禁用滑动时不跟手且拖动不关闭，按钮仍可用', () => {
    render(
      <ToastProvider swipeToDismiss={false}>
        <Probe />
      </ToastProvider>,
    )
    fireEvent.click(screen.getByText('fire-success'))
    const card = screen.getByRole('status')
    fireEvent.pointerDown(card, pointer)
    fireEvent.pointerMove(card, { ...pointer, clientX: 220 })
    expect(card.style.transform).toBe('')
    fireEvent.pointerUp(card, { ...pointer, clientX: 220 })
    fireEvent.click(card)
    expect(card).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('关闭消息'))
    expect(card).not.toBeInTheDocument()
  })

  it('滑走等待中的任务，完成后不再弹出', async () => {
    const { api } = setup()
    act(() => {
      void api.promise(Promise.resolve(), messages)
    })
    const card = screen.getByRole('status')
    fireEvent.pointerDown(card, pointer)
    fireEvent.pointerUp(card, { ...pointer, clientX: 30 })
    await act(async () => {})
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('Toast 堆叠结构', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  function stackParts() {
    const stack = screen.getByRole('region', { name: '消息通知' })
    const list = Array.from(stack.children).find((el) => el.tagName === 'DIV')!
    return { stack, list }
  }

  it.each([
    'top-left',
    'top-center',
    'top-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
  ] as const)('%s：展开按钮在列表前方 DOM 位置（屏幕外侧固定端）并切换 aria-expanded', (position) => {
    let api!: ReturnType<typeof useToast>
    function Capture() {
      api = useToast()
      return null
    }
    render(
      <ToastProvider position={position}>
        <Capture />
      </ToastProvider>,
    )
    act(() => {
      api.info('第一条')
      api.info('第二条')
      api.info('第三条')
    })

    const { stack, list } = stackParts()
    expect(stack).toHaveAttribute('data-position', position)
    const bottom = position.startsWith('bottom')
    // 外层与列表同为 flex-col（顶部）或 flex-col-reverse（底部），DOM 首子 toggle 即落在贴屏幕外侧的一端
    expect(stack).toHaveClass(bottom ? 'flex-col-reverse' : 'flex-col')
    expect(list).toHaveClass(bottom ? 'flex-col-reverse' : 'flex-col')

    const toggle = screen.getByRole('button', { name: '展开 3 条消息' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(stack.firstElementChild).toBe(toggle)
    expect(toggle.nextElementSibling).toBe(list)

    fireEvent.click(toggle)
    const collapse = screen.getByRole('button', { name: '收起 3 条消息' })
    expect(collapse).toHaveAttribute('aria-expanded', 'true')
    expect(stack.firstElementChild).toBe(collapse)

    fireEvent.click(collapse)
    expect(screen.getByRole('button', { name: '展开 3 条消息' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('折叠态后层卡片禁用指针交互且不渲染操作按钮，展开后恢复并暂停计时', () => {
    let api!: ReturnType<typeof useToast>
    function Capture() {
      api = useToast()
      return null
    }
    render(
      <ToastProvider>
        <Capture />
      </ToastProvider>,
    )
    const onUndo = vi.fn()
    act(() => {
      for (const label of ['一', '二', '三']) {
        api.info(`消息${label}`, { duration: 1000, action: { label: '撤销', onClick: onUndo } })
      }
    })

    const { list } = stackParts()
    const collapsedCards = Array.from(list.children)
    expect(collapsedCards).toHaveLength(3)
    expect(collapsedCards[0]).not.toHaveClass('pointer-events-none')
    expect(collapsedCards[1]).toHaveClass('pointer-events-none')
    expect(collapsedCards[2]).toHaveClass('pointer-events-none')
    expect(screen.getAllByLabelText('关闭消息')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: '撤销' })).toHaveLength(1)

    advance(400)
    fireEvent.click(screen.getByText('展开 3 条消息'))
    const expandedCards = Array.from(list.children)
    for (const card of expandedCards) expect(card).not.toHaveClass('pointer-events-none')
    expect(screen.getAllByLabelText('关闭消息')).toHaveLength(3)
    expect(screen.getAllByRole('button', { name: '撤销' })).toHaveLength(3)

    advance(4000)
    expect(screen.getAllByRole('status')).toHaveLength(3)

    fireEvent.click(screen.getByText('收起 3 条消息'))
    advance(599)
    expect(screen.getAllByRole('status')).toHaveLength(3)
    advance(1)
    expect(screen.queryByRole('status')).toBeNull()
  })
})
