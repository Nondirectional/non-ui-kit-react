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
