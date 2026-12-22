import { useState } from 'react'
import { Badge, Select, SelectItem } from '@non/ui'

const BEAN_OPTIONS = [
  {
    value: 'yunnan',
    label: '中国云南 · 普洱',
    process: '厌氧日晒',
    notes: '莓果、红酒、黑巧',
    altitude: '1,400–1,700 m',
  },
  {
    value: 'ethiopia',
    label: '埃塞俄比亚 · 耶加雪菲',
    process: '水洗',
    notes: '茉莉花、柠檬、蜂蜜',
    altitude: '1,900–2,200 m',
  },
  {
    value: 'colombia',
    label: '哥伦比亚 · 慧兰',
    process: '水洗',
    notes: '焦糖、红苹果、坚果',
    altitude: '1,600–1,900 m',
  },
  {
    value: 'panama',
    label: '巴拿马 · 翡翠庄园',
    process: '日晒',
    notes: '白花、柑橘、热带水果',
    altitude: '1,600–1,800 m',
  },
  {
    value: 'kenya',
    label: '肯尼亚 · 涅里',
    process: '水洗',
    notes: '黑加仑、番茄、甘蔗',
    altitude: '1,700–2,000 m',
  },
  {
    value: 'brazil',
    label: '巴西 · 喜拉多',
    process: '半日晒',
    notes: '榛果、可可、焦糖',
    altitude: '1,000–1,300 m',
  },
  {
    value: 'guatemala',
    label: '危地马拉 · 安提瓜',
    process: '水洗',
    notes: '烟熏、可可、橙皮',
    altitude: '1,500–1,700 m',
  },
  {
    value: 'indonesia',
    label: '印度尼西亚 · 曼特宁',
    process: '湿刨',
    notes: '雪松、黑巧、香料',
    altitude: '1,100–1,500 m',
  },
  {
    value: 'rwanda',
    label: '卢旺达 · 基伍湖',
    process: '水洗',
    notes: '红茶、柑橘、红糖',
    altitude: '1,700–2,000 m',
  },
  {
    value: 'costa-rica',
    label: '哥斯达黎加 · 塔拉珠',
    process: '蜜处理',
    notes: '杏桃、蜂蜜、杏仁',
    altitude: '1,500–1,800 m',
  },
]

export default function SelectExample() {
  const [bean, setBean] = useState('yunnan')
  const selected = BEAN_OPTIONS.find((option) => option.value === bean) ?? BEAN_OPTIONS[0]

  return (
    <div className="w-full space-y-4">
      <div>
        <label
          htmlFor="example-bean-origin"
          className="mb-1.5 block text-xs font-medium text-fg-muted"
        >
          本周手冲豆
        </label>
        <Select
          id="example-bean-origin"
          value={bean}
          onValueChange={setBean}
          placeholder="搜索产地并选择"
          searchable
        >
          {BEAN_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
        <p className="mt-1.5 text-xs text-fg-muted">
          展开后输入产地名称搜索，按 ↑/↓ 切换，Enter 确认，Esc 关闭。
        </p>
      </div>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">当前选中</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p className="font-medium text-fg">{selected.label}</p>
          <Badge variant="accent">{selected.process}</Badge>
        </div>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-fg-muted">风味描述</dt>
            <dd className="mt-0.5 text-fg">{selected.notes}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">种植海拔</dt>
            <dd className="mt-0.5 font-mono text-fg">{selected.altitude}</dd>
          </div>
        </dl>
        <p className="mt-3 border-t border-border pt-2 font-mono text-xs text-fg-subtle">
          value: {bean}
        </p>
      </div>
    </div>
  )
}
