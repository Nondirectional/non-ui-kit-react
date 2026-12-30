import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderInTheme } from '../../test/theme'
import { FileUpload } from './FileUpload'
import type { FileUploadRejection } from './FileUpload'

afterEach(cleanup)

function makeFile(name: string, type = '', bytes = 16): File {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: bytes })
  return file
}

function setInputFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: Object.assign([...files], { item: (i: number) => files[i] ?? null }),
  })
  fireEvent.change(input)
}

function makeDataTransfer(files: File[], types = ['Files']): DataTransfer {
  return {
    files,
    items: files.map((file) => ({ kind: 'file', type: file.type, getAsFile: () => file })),
    types,
    dropEffect: 'none',
  } as unknown as DataTransfer
}

function getDropzone(): HTMLDivElement {
  return document.querySelector('[data-drag-state]') as HTMLDivElement
}

function getFileInput(): HTMLInputElement {
  return document.querySelector('input[type="file"]') as HTMLInputElement
}

describe('FileUpload 选择与受控契约', () => {
  it('点击按钮触发隐藏 input；原生 button 可键盘聚焦并带 aria-describedby', () => {
    render(<FileUpload />)
    const button = screen.getByRole('button', { name: '选择文件' })
    const input = getFileInput()
    const click = vi.spyOn(input, 'click').mockImplementation(() => {})

    expect(button.tagName).toBe('BUTTON')
    expect(button).toHaveAttribute('aria-describedby')
    expect(input).toHaveAttribute('tabindex', '-1')
    expect(input).toHaveAttribute('aria-hidden', 'true')
    expect(input).toHaveAttribute('multiple', '')

    fireEvent.click(button)
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('非受控 defaultValue 可展示并在新增/移除后自行更新', () => {
    const initial = makeFile('init.txt', 'text/plain')
    const added = makeFile('next.txt', 'text/plain')
    const onChange = vi.fn()
    render(<FileUpload defaultValue={[initial]} onChange={onChange} />)

    expect(screen.getByText('init.txt')).toBeInTheDocument()
    setInputFiles(getFileInput(), [added])
    expect(onChange).toHaveBeenCalledWith([initial, added])
    expect(screen.getByText('next.txt')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '移除 init.txt' }))
    expect(onChange).toHaveBeenLastCalledWith([added])
    expect(screen.queryByText('init.txt')).not.toBeInTheDocument()
    expect(screen.getByText('next.txt')).toBeInTheDocument()
  })

  it('受控 value 完全由外部驱动，onChange 不自行改写列表', () => {
    const a = makeFile('a.txt', 'text/plain')
    const b = makeFile('b.txt', 'text/plain')
    const onChange = vi.fn()
    const { rerender } = render(<FileUpload value={[a]} onChange={onChange} />)

    setInputFiles(getFileInput(), [b])
    expect(onChange).toHaveBeenCalledWith([a, b])
    expect(screen.getByText('a.txt')).toBeInTheDocument()
    expect(screen.queryByText('b.txt')).not.toBeInTheDocument()

    rerender(<FileUpload value={[a, b]} onChange={onChange} />)
    expect(screen.getByText('b.txt')).toBeInTheDocument()
  })

  it('移除只调用 onChange，不触发 onDrop；禁用时不可移除', () => {
    const a = makeFile('a.txt', 'text/plain')
    const onDrop = vi.fn()
    const onChange = vi.fn()
    render(
      <FileUpload defaultValue={[a]} onDrop={onDrop} onChange={onChange} />,
    )

    fireEvent.click(screen.getByRole('button', { name: '移除 a.txt' }))
    expect(onChange).toHaveBeenCalledWith([])
    expect(onDrop).not.toHaveBeenCalled()
    expect(screen.getByText('尚未选择文件')).toBeInTheDocument()

    cleanup()
    render(<FileUpload defaultValue={[a]} onDrop={onDrop} onChange={onChange} disabled />)
    expect(screen.getByRole('button', { name: '移除 a.txt' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '移除 a.txt' }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('每次选择后重置原生 input.value，允许重复选择同一个文件', () => {
    const a = makeFile('same.txt', 'text/plain')
    const onChange = vi.fn()
    render(<FileUpload onChange={onChange} />)
    const input = getFileInput()

    setInputFiles(input, [a])
    expect(input.value).toBe('')
    setInputFiles(input, [a])
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith([a, a])
  })

  it('multiple=false 时替换旧文件，多余候选文件以 too-many-files 拒绝', () => {
    const a = makeFile('a.txt', 'text/plain')
    const b = makeFile('b.txt', 'text/plain')
    const c = makeFile('c.txt', 'text/plain')
    const onDrop = vi.fn()
    render(<FileUpload defaultValue={[a]} multiple={false} onDrop={onDrop} />)

    expect(getFileInput()).not.toHaveAttribute('multiple', '')
    setInputFiles(getFileInput(), [b, c])

    expect(onDrop).toHaveBeenCalledWith(
      [b],
      [{ file: c, errors: [{ code: 'too-many-files', message: '最多选择 1 个文件' }] }],
    )
    expect(screen.getByText('b.txt')).toBeInTheDocument()
    expect(screen.queryByText('a.txt')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '移除 c.txt' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('alert')).getByText('c.txt')).toBeInTheDocument()
  })
})

describe('FileUpload 校验与拒绝提示', () => {
  it('accept 支持精确 MIME、image/* 通配符与 .ext 后缀（大小写不敏感、空 type 回退后缀）', () => {
    const png = makeFile('a.png', 'image/png')
    const jpg = makeFile('b.jpg', 'image/jpeg')
    const pdf = makeFile('c.PDF', '')
    const txt = makeFile('d.txt', 'text/plain')
    const onDrop = vi.fn()
    render(<FileUpload accept="image/*, .pdf" onDrop={onDrop} />)

    setInputFiles(getFileInput(), [png, jpg, pdf, txt])
    expect(onDrop.mock.calls[0][0]).toEqual([png, jpg, pdf])
    expect(onDrop.mock.calls[0][1]).toEqual([
      {
        file: txt,
        errors: [{ code: 'file-invalid-type', message: '文件类型须为 image/*, .pdf' }],
      },
    ])
  })

  it('maxSize 按字节拒绝并给出可读大小，通过文件仍进入列表', () => {
    const small = makeFile('small.bin', 'application/octet-stream', 1024)
    const large = makeFile('large.bin', 'application/octet-stream', 5 * 1024 * 1024)
    const onDrop = vi.fn()
    render(<FileUpload maxSize={2 * 1024 * 1024} onDrop={onDrop} />)

    setInputFiles(getFileInput(), [small, large])
    expect(onDrop.mock.calls[0][0]).toEqual([small])
    expect(onDrop.mock.calls[0][1][0].errors).toEqual([
      { code: 'file-too-large', message: '文件大小不能超过 2 MB' },
    ])
    expect(screen.getByRole('alert')).toHaveTextContent('large.bin')
    expect(screen.getByRole('alert')).toHaveTextContent('文件大小不能超过 2 MB')
  })

  it('maxFiles 累计已有文件计数，超额部分拒绝', () => {
    const a = makeFile('a.txt', 'text/plain')
    const b = makeFile('b.txt', 'text/plain')
    const c = makeFile('c.txt', 'text/plain')
    const onDrop = vi.fn()
    render(<FileUpload defaultValue={[a]} maxFiles={2} onDrop={onDrop} />)

    setInputFiles(getFileInput(), [b, c])
    expect(onDrop.mock.calls[0][0]).toEqual([b])
    expect(onDrop.mock.calls[0][1]).toEqual([
      { file: c, errors: [{ code: 'too-many-files', message: '最多选择 2 个文件' }] },
    ])
    expect(screen.getByText('b.txt')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '移除 c.txt' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('alert')).getByText('c.txt')).toBeInTheDocument()
  })

  it('单文件同时命中的多项错误全部收集', () => {
    const bad = makeFile('bad.txt', 'text/plain', 4096)
    const onDrop = vi.fn<(accepted: File[], rejections: FileUploadRejection[]) => void>()
    render(<FileUpload accept="image/*" maxSize={1024} onDrop={onDrop} />)

    setInputFiles(getFileInput(), [bad])
    expect(onDrop.mock.calls[0][0]).toEqual([])
    expect(onDrop.mock.calls[0][1][0].errors.map((e) => e.code)).toEqual([
      'file-invalid-type',
      'file-too-large',
    ])
  })

  it('validator 自定义拒绝，getErrorMessage 与 labels 覆盖默认文案', () => {
    const tooBig = makeFile('big.bin', '', 2048)
    const forbidden = makeFile('secret.txt', 'text/plain')
    const onDrop = vi.fn<(accepted: File[], rejections: FileUploadRejection[]) => void>()
    render(
      <FileUpload
        maxSize={1024}
        validator={(file) => (file.name === 'secret.txt' ? '禁止上传此文件' : null)}
        getErrorMessage={(error) => (error.code === 'file-too-large' ? '超过 1 KB 限制' : undefined)}
        labels={{ rejectTitle: '校验失败', remove: (name) => `删除 ${name}` }}
        onDrop={onDrop}
      />,
    )

    setInputFiles(getFileInput(), [tooBig, forbidden])
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('校验失败')
    expect(alert).toHaveTextContent('超过 1 KB 限制')
    expect(alert).toHaveTextContent('禁止上传此文件')
    expect(onDrop.mock.calls[0][0]).toEqual([])
    expect(onDrop.mock.calls[0][1].map((r) => r.errors[0].code)).toEqual([
      'file-too-large',
      'custom',
    ])
  })

  it('下一次成功选择刷新拒绝列表', () => {
    const bad = makeFile('bad.txt', 'text/plain')
    const good = makeFile('good.png', 'image/png')
    render(<FileUpload accept="image/*" />)

    setInputFiles(getFileInput(), [bad])
    expect(screen.getByRole('alert')).toBeInTheDocument()
    setInputFiles(getFileInput(), [good])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('good.png')).toBeInTheDocument()
  })

  it('全部文件被拒绝时仍调用 onDrop，但不触发 onChange', () => {
    const bad = makeFile('bad.txt', 'text/plain')
    const onDrop = vi.fn()
    const onChange = vi.fn()
    render(<FileUpload accept="image/*" onDrop={onDrop} onChange={onChange} />)

    setInputFiles(getFileInput(), [bad])
    expect(onDrop).toHaveBeenCalledTimes(1)
    expect(onDrop.mock.calls[0][0]).toEqual([])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('accept=*/* 放行所有类型；精确 MIME 匹配大小写不敏感', () => {
    const pdf = makeFile('doc.bin', 'APPLICATION/PDF')
    const onDrop = vi.fn()
    render(<FileUpload accept="application/pdf" onDrop={onDrop} />)
    setInputFiles(getFileInput(), [pdf])
    expect(onDrop.mock.calls[0][0]).toEqual([pdf])

    cleanup()
    const any = makeFile('anything.xyz', '')
    const onDropAny = vi.fn()
    render(<FileUpload accept="*/*" onDrop={onDropAny} />)
    setInputFiles(getFileInput(), [any])
    expect(onDropAny.mock.calls[0][0]).toEqual([any])
  })

  it('maxFiles=0 拒绝所有通过校验的文件', () => {
    const file = makeFile('a.txt', 'text/plain')
    const onDrop = vi.fn()
    render(<FileUpload maxFiles={0} onDrop={onDrop} />)
    setInputFiles(getFileInput(), [file])
    expect(onDrop.mock.calls[0][0]).toEqual([])
    expect(onDrop.mock.calls[0][1][0].errors).toEqual([
      { code: 'too-many-files', message: '最多选择 0 个文件' },
    ])
  })

  it('validator 返回空串时使用兜底文案，且先于数量判定短路', () => {
    const file = makeFile('a.txt', 'text/plain')
    const onDrop = vi.fn()
    render(<FileUpload maxFiles={0} validator={() => ''} onDrop={onDrop} />)
    setInputFiles(getFileInput(), [file])
    expect(onDrop.mock.calls[0][0]).toEqual([])
    expect(onDrop.mock.calls[0][1][0].errors).toEqual([
      { code: 'custom', message: '文件校验未通过' },
    ])
    expect(screen.getByRole('alert')).toHaveTextContent('文件校验未通过')
  })

  it('getErrorMessage 与 labels 可覆盖提示与文案', () => {
    const bad = makeFile('bad.txt', 'text/plain')
    render(
      <FileUpload
        accept="image/*"
        maxFiles={0}
        getErrorMessage={(error) => `自定义:${error.code}`}
        labels={{ trigger: '浏览', hint: '拖拽也可以', empty: '空空如也' }}
      />,
    )
    expect(screen.getByRole('button', { name: '浏览' })).toBeInTheDocument()
    expect(screen.getByText('拖拽也可以')).toBeInTheDocument()
    expect(screen.getByText('空空如也')).toBeInTheDocument()
    setInputFiles(getFileInput(), [bad])
    expect(screen.getByRole('alert')).toHaveTextContent('自定义:file-invalid-type')

    cleanup()
    const good = makeFile('good.png', 'image/png')
    render(
      <FileUpload
        accept="image/*"
        maxFiles={0}
        getErrorMessage={(error) => `自定义:${error.code}`}
      />,
    )
    setInputFiles(getFileInput(), [good])
    expect(screen.getByRole('alert')).toHaveTextContent('自定义:too-many-files')
  })
})

describe('FileUpload 拖拽、禁用与明暗', () => {
  it('拖拽进入/离开切换 data-drag-state，drop 处理文件并阻止默认行为', () => {
    const file = makeFile('drop.png', 'image/png')
    const onDrop = vi.fn()
    render(<FileUpload accept="image/*" onDrop={onDrop} />)
    const zone = getDropzone()
    const dataTransfer = makeDataTransfer([file])

    expect(zone).toHaveAttribute('data-drag-state', 'idle')
    expect(zone).toHaveClass('shadow-inset')
    fireEvent.dragEnter(zone, { dataTransfer })
    expect(zone).toHaveAttribute('data-drag-state', 'active')
    expect(screen.getByRole('button', { name: '松开即可添加文件' })).toBeInTheDocument()

    fireEvent.dragLeave(zone, { dataTransfer })
    expect(zone).toHaveAttribute('data-drag-state', 'idle')

    fireEvent.dragEnter(zone, { dataTransfer })
    fireEvent.drop(zone, { dataTransfer })
    expect(zone).toHaveAttribute('data-drag-state', 'idle')
    expect(onDrop).toHaveBeenCalledWith([file], [])
    expect(screen.getByText('drop.png')).toBeInTheDocument()

    const outsideDrop = new Event('drop', { bubbles: true, cancelable: true })
    Object.defineProperty(outsideDrop, 'dataTransfer', { value: dataTransfer })
    document.dispatchEvent(outsideDrop)
    expect(outsideDrop.defaultPrevented).toBe(true)
  })

  it('非文件 dragover/drop 不被局部或 document 监听器 preventDefault', () => {
    render(<FileUpload />)
    const zone = getDropzone()
    const textDrag = {
      types: ['text/plain'],
      files: [],
      items: [{ kind: 'string', type: 'text/plain', getAsString: () => 'hello' }],
      dropEffect: 'none',
    } as unknown as DataTransfer

    const localOver = fireEvent.dragOver(zone, { dataTransfer: textDrag })
    expect(localOver).toBe(true)
    const localDrop = fireEvent.drop(zone, { dataTransfer: textDrag })
    expect(localDrop).toBe(true)

    const outsideDrop = new Event('drop', { bubbles: true, cancelable: true })
    Object.defineProperty(outsideDrop, 'dataTransfer', { value: textDrag })
    document.dispatchEvent(outsideDrop)
    expect(outsideDrop.defaultPrevented).toBe(false)

    const outsideOver = new Event('dragover', { bubbles: true, cancelable: true })
    Object.defineProperty(outsideOver, 'dataTransfer', { value: textDrag })
    document.dispatchEvent(outsideOver)
    expect(outsideOver.defaultPrevented).toBe(false)
  })

  it('document 守卫识别 types / files / items 三种文件拖放形态', () => {
    render(<FileUpload />)
    const file = makeFile('a.png', 'image/png')
    const shapes = [
      { types: ['Files'], files: [], items: [] },
      { types: [], files: [file], items: [] },
      { types: [], files: [], items: [{ kind: 'file', type: file.type, getAsFile: () => file }] },
    ]
    for (const shape of shapes) {
      const event = new Event('drop', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'dataTransfer', { value: shape })
      document.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
    }
  })

  it('多实例挂载：卸载一个仍拦截文件 drop，全部卸载后释放', () => {
    const first = render(<FileUpload />)
    const second = render(<FileUpload />)
    const makeFileDrop = () => {
      const event = new Event('drop', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'dataTransfer', { value: makeDataTransfer([makeFile('a.png')]) })
      return event
    }

    first.unmount()
    const whileOneMounted = makeFileDrop()
    document.dispatchEvent(whileOneMounted)
    expect(whileOneMounted.defaultPrevented).toBe(true)

    second.unmount()
    const afterAllUnmounted = makeFileDrop()
    document.dispatchEvent(afterAllUnmounted)
    expect(afterAllUnmounted.defaultPrevented).toBe(false)
  })

  it('拖拽嵌套 enter/leave 用计数避免提前退出；仅 items 的 drop 也能读出文件', () => {
    const file = makeFile('item.png', 'image/png')
    const onDrop = vi.fn()
    render(<FileUpload onDrop={onDrop} />)
    const zone = getDropzone()
    const dt = makeDataTransfer([file])

    fireEvent.dragEnter(zone, { dataTransfer: dt })
    fireEvent.dragEnter(zone, { dataTransfer: dt })
    fireEvent.dragLeave(zone, { dataTransfer: dt })
    expect(zone).toHaveAttribute('data-drag-state', 'active')

    const itemsOnly = {
      files: [],
      items: [{ kind: 'file', type: file.type, getAsFile: () => file }],
      types: ['Files'],
    } as unknown as DataTransfer
    fireEvent.drop(zone, { dataTransfer: itemsOnly })
    expect(zone).toHaveAttribute('data-drag-state', 'idle')
    expect(onDrop).toHaveBeenCalledWith([file], [])
  })

  it('卸载后释放 document 级文件拖放默认行为阻止', () => {
    const { unmount } = render(<FileUpload />)
    unmount()
    const outsideDrop = new Event('drop', { bubbles: true, cancelable: true })
    Object.defineProperty(outsideDrop, 'dataTransfer', { value: makeDataTransfer([makeFile('a.png')]) })
    document.dispatchEvent(outsideDrop)
    expect(outsideDrop.defaultPrevented).toBe(false)
  })

  it('拖拽期数量超额预判拒绝态', () => {
    const a = makeFile('a.txt', 'text/plain')
    const b = makeFile('b.txt', 'text/plain')
    render(<FileUpload maxFiles={1} />)
    fireEvent.dragEnter(getDropzone(), { dataTransfer: makeDataTransfer([a, b]) })
    expect(getDropzone()).toHaveAttribute('data-drag-state', 'reject')
  })

  it('accept 含扩展名 token 时拖拽期不因 MIME 误判拒绝，drop 后按后缀放行', () => {
    const pdf = makeFile('doc.pdf', 'application/pdf')
    const onDrop = vi.fn()
    render(<FileUpload accept=".pdf" onDrop={onDrop} />)
    const zone = getDropzone()
    const dt = makeDataTransfer([pdf])
    fireEvent.dragEnter(zone, { dataTransfer: dt })
    expect(zone).toHaveAttribute('data-drag-state', 'active')
    fireEvent.drop(zone, { dataTransfer: dt })
    expect(onDrop).toHaveBeenCalledWith([pdf], [])
  })

  it('拖拽期可根据 MIME 预判拒绝态，但 dropEffect 保持 copy 以便 drop 后校验', () => {
    const txt = makeFile('a.txt', 'text/plain')
    const onDrop = vi.fn()
    render(<FileUpload accept="image/*" onDrop={onDrop} />)
    const zone = getDropzone()
    const dt = makeDataTransfer([txt])
    fireEvent.dragEnter(zone, { dataTransfer: dt })
    expect(zone).toHaveAttribute('data-drag-state', 'reject')
    fireEvent.dragOver(zone, { dataTransfer: dt })
    expect(dt.dropEffect).toBe('copy')

    fireEvent.drop(zone, { dataTransfer: dt })
    expect(onDrop).toHaveBeenCalledWith([], [
      { file: txt, errors: [{ code: 'file-invalid-type', message: '文件类型须为 image/*' }] },
    ])
    expect(screen.getByRole('alert')).toHaveTextContent('a.txt')
  })

  it('reject 态 drop 仍按名额部分接受并展示其余拒绝原因', () => {
    const good = makeFile('good.png', 'image/png', 64)
    const bad = makeFile('bad.txt', 'text/plain', 64)
    const big = makeFile('big.png', 'image/png', 4096)
    const onDrop = vi.fn<(accepted: File[], rejections: FileUploadRejection[]) => void>()
    render(<FileUpload accept="image/*" maxSize={1024} maxFiles={2} onDrop={onDrop} />)
    const zone = getDropzone()
    const dt = makeDataTransfer([good, bad, big])

    fireEvent.dragEnter(zone, { dataTransfer: dt })
    expect(zone).toHaveAttribute('data-drag-state', 'reject')
    fireEvent.dragOver(zone, { dataTransfer: dt })
    expect(dt.dropEffect).toBe('copy')
    fireEvent.drop(zone, { dataTransfer: dt })

    expect(onDrop.mock.calls[0][0]).toEqual([good])
    expect(onDrop.mock.calls[0][1].map((r) => r.errors[0].code)).toEqual([
      'file-invalid-type',
      'file-too-large',
    ])
    expect(screen.getByText('good.png')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('bad.txt')
    expect(screen.getByRole('alert')).toHaveTextContent('big.png')
  })

  it('禁用时 dragOver dropEffect 为 none', () => {
    const dt = makeDataTransfer([makeFile('a.png', 'image/png')])
    render(<FileUpload disabled />)
    fireEvent.dragEnter(getDropzone(), { dataTransfer: dt })
    fireEvent.dragOver(getDropzone(), { dataTransfer: dt })
    expect(dt.dropEffect).toBe('none')
  })

  it('禁用时按钮与 input 均禁用，选择、拖拽和 drop 均不响应', () => {
    const file = makeFile('a.png', 'image/png')
    const onDrop = vi.fn()
    const onChange = vi.fn()
    render(<FileUpload disabled onDrop={onDrop} onChange={onChange} />)
    const zone = getDropzone()

    expect(screen.getByRole('button', { name: '选择文件' })).toBeDisabled()
    expect(getFileInput()).toBeDisabled()
    fireEvent.dragEnter(zone, { dataTransfer: makeDataTransfer([file]) })
    expect(zone).toHaveAttribute('data-drag-state', 'idle')
    fireEvent.drop(zone, { dataTransfer: makeDataTransfer([file]) })
    setInputFiles(getFileInput(), [file])
    expect(onDrop).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('accept 扩展名匹配大小写不敏感且支持 .tar.gz 等复合后缀', () => {
    const archive = makeFile('DATA.TAR.GZ', '')
    const pdf = makeFile('report.PDF', 'application/pdf')
    const other = makeFile('notes.gz', '')
    const onDrop = vi.fn()
    render(<FileUpload accept=".tar.gz, .PDF" onDrop={onDrop} />)
    setInputFiles(getFileInput(), [archive, pdf, other])
    expect(onDrop.mock.calls[0][0]).toEqual([archive, pdf])
    expect(onDrop.mock.calls[0][1]).toEqual([
      { file: other, errors: [{ code: 'file-invalid-type', message: '文件类型须为 .tar.gz, .PDF' }] },
    ])
  })

  it('超长文件名与拒绝原因带 wrap-anywhere，避免窄屏溢出', () => {
    const longName = `${'very-long-segment-'.repeat(8)}.tar.gz`
    const bad = makeFile(longName, 'text/plain')
    const good = makeFile(longName, 'image/png')
    render(<FileUpload accept="image/*" defaultValue={[good]} />)
    expect(screen.getByTitle(longName)).toHaveClass('truncate')
    setInputFiles(getFileInput(), [bad])
    const alert = screen.getByRole('alert')
    expect(alert.querySelector('li')).toHaveClass('wrap-anywhere')
    expect(alert).toHaveClass('shadow-card')
    expect(screen.getByTitle(longName).closest('li')).toHaveClass('shadow-card')
    expect(alert).toHaveTextContent('文件类型须为 image/*')
  })

  it('暗色容器内 DOM 与类串与亮色一致（零 dark: 分支）', () => {
    const file = makeFile('a.png', 'image/png')
    const light = renderInTheme(<FileUpload defaultValue={[file]} />, 'light')
    const lightHtml = light.container.firstElementChild?.innerHTML.replace(/_r_[a-z0-9]+_/g, '_ID_')
    const lightClasses = within(light.container)
      .getAllByRole('button')
      .map((button) => button.className)
    cleanup()

    const dark = renderInTheme(<FileUpload defaultValue={[file]} />, 'dark')
    expect(dark.container.firstElementChild?.innerHTML.replace(/_r_[a-z0-9]+_/g, '_ID_')).toBe(
      lightHtml,
    )
    expect(
      within(dark.container)
        .getAllByRole('button')
        .map((button) => button.className),
    ).toEqual(lightClasses)
  })
})
