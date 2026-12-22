import {
  IconAlertTriangle,
  IconArrowUp,
  IconBell,
  IconBoard,
  IconBook,
  IconBrain,
  IconCalendar,
  IconChart,
  IconChat,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconDept,
  IconDeploy,
  IconDownload,
  IconFeedback,
  IconFileText,
  IconInbox,
  IconInfo,
  IconKey,
  IconLogout,
  IconMessage,
  IconMonitor,
  IconMoon,
  IconMore,
  IconPipeline,
  IconPlus,
  IconShield,
  IconSliders,
  IconSparkle,
  IconStop,
  IconSun,
  IconUser,
  IconUsers,
  IconX,
} from '@non/ui'

const ICONS = [
  { name: 'IconAlertTriangle', Icon: IconAlertTriangle },
  { name: 'IconArrowUp', Icon: IconArrowUp },
  { name: 'IconBell', Icon: IconBell },
  { name: 'IconBoard', Icon: IconBoard },
  { name: 'IconBook', Icon: IconBook },
  { name: 'IconBrain', Icon: IconBrain },
  { name: 'IconCalendar', Icon: IconCalendar },
  { name: 'IconChart', Icon: IconChart },
  { name: 'IconChat', Icon: IconChat },
  { name: 'IconCheck', Icon: IconCheck },
  { name: 'IconChevronDown', Icon: IconChevronDown },
  { name: 'IconChevronLeft', Icon: IconChevronLeft },
  { name: 'IconChevronRight', Icon: IconChevronRight },
  { name: 'IconClock', Icon: IconClock },
  { name: 'IconDept', Icon: IconDept },
  { name: 'IconDeploy', Icon: IconDeploy },
  { name: 'IconDownload', Icon: IconDownload },
  { name: 'IconFeedback', Icon: IconFeedback },
  { name: 'IconFileText', Icon: IconFileText },
  { name: 'IconInbox', Icon: IconInbox },
  { name: 'IconInfo', Icon: IconInfo },
  { name: 'IconKey', Icon: IconKey },
  { name: 'IconLogout', Icon: IconLogout },
  { name: 'IconMessage', Icon: IconMessage },
  { name: 'IconMonitor', Icon: IconMonitor },
  { name: 'IconMoon', Icon: IconMoon },
  { name: 'IconMore', Icon: IconMore },
  { name: 'IconPipeline', Icon: IconPipeline },
  { name: 'IconPlus', Icon: IconPlus },
  { name: 'IconShield', Icon: IconShield },
  { name: 'IconSliders', Icon: IconSliders },
  { name: 'IconSparkle', Icon: IconSparkle },
  { name: 'IconStop', Icon: IconStop },
  { name: 'IconSun', Icon: IconSun },
  { name: 'IconUser', Icon: IconUser },
  { name: 'IconUsers', Icon: IconUsers },
  { name: 'IconX', Icon: IconX },
]

export default function IconsExample() {
  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-fg">公开图标</p>
        <p className="font-mono text-xs text-fg-muted">{ICONS.length} 个 · 16px 网格</p>
      </div>
      <ul
        aria-label="公开图标列表"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
      >
        {ICONS.map(({ name, Icon }) => (
          <li
            key={name}
            className="flex min-w-0 flex-col items-center gap-1.5 rounded-md border border-border bg-bg px-2 py-2.5"
          >
            <Icon size={20} className="text-fg" />
            <code className="max-w-full break-all text-center font-mono text-xs leading-4 text-fg-muted">
              {name}
            </code>
          </li>
        ))}
      </ul>
    </div>
  )
}
