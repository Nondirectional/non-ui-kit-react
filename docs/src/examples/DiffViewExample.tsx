import { useState } from 'react'
import { Badge, Button, DiffView, diffLines } from '@non/ui'

const BEFORE = `store: 梧桐店
open: 08:00-22:00
coldBrew: 18
memberOnly: false
delivery: false`

const AFTER = `store: 梧桐店
open: 08:30-22:00
coldBrew: 24
memberOnly: false
delivery: true`

const DIFF = diffLines(BEFORE, AFTER)

export default function DiffViewExample() {
  const [changesOnly, setChangesOnly] = useState(false)
  const rows = changesOnly
    ? DIFF.lines.filter((line) => line.type !== 'ctx')
    : DIFF.lines

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-fg">门店配置变更</p>
          <Badge variant="success" aria-label={`新增 ${DIFF.added} 行`}>
            +{DIFF.added}
          </Badge>
          <Badge variant="danger" aria-label={`删除 ${DIFF.removed} 行`}>
            -{DIFF.removed}
          </Badge>
        </div>
        <Button
          size="sm"
          variant={changesOnly ? 'primary' : 'secondary'}
          aria-pressed={changesOnly}
          onClick={() => setChangesOnly((current) => !current)}
        >
          仅看变更
        </Button>
      </div>
      <DiffView rows={rows} />
    </div>
  )
}
