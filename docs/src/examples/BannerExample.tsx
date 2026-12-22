import { useState } from 'react'
import { Banner, Button } from '@non/ui'

export default function BannerExample() {
  const [acknowledged, setAcknowledged] = useState(false)

  return (
    <div className="w-full space-y-3">
      <Banner tone="info">
        门店库存将在今晚 22:00 自动同步，预计持续 10 分钟。
      </Banner>

      <Banner tone="warning">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {acknowledged
              ? '已确认库存提醒。'
              : '燕麦奶库存偏低，当前仅余 6 盒。'}
          </span>
          <Button
            size="sm"
            onClick={() => setAcknowledged((value) => !value)}
          >
            {acknowledged ? '恢复提醒' : '知道了'}
          </Button>
        </div>
      </Banner>

      <Banner tone="danger">
        支付回调连续失败 3 次，请检查商户凭证后重试。
      </Banner>
    </div>
  )
}
