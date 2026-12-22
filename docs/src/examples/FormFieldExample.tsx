import { useState } from 'react'
import { FormField, Input } from '@non/ui'

export default function FormFieldExample() {
  const [storeName, setStoreName] = useState('山岚咖啡梧桐店')
  const [touched, setTouched] = useState(false)
  const trimmedName = storeName.trim()
  const error = touched && trimmedName === '' ? '请输入门店名称' : undefined

  const handleChange = (value: string) => {
    setStoreName(value)
    if (touched && value.trim() !== '') setTouched(false)
  }

  return (
    <div className="w-full space-y-4">
      <FormField
        label="门店名称"
        htmlFor="example-store-name"
        required
        hint="展示在菜单页和订单小票上，最多 20 个字。"
        error={error}
      >
        <Input
          id="example-store-name"
          value={storeName}
          maxLength={20}
          required
          aria-invalid={Boolean(error)}
          placeholder="例如：山岚咖啡梧桐店"
          onChange={(event) => handleChange(event.target.value)}
          onBlur={() => setTouched(true)}
        />
      </FormField>

      <div className="rounded-md border border-border bg-bg p-4">
        <p className="text-xs font-medium text-fg-muted">当前字段值</p>
        <p className="mt-1 wrap-anywhere text-sm text-fg">
          {trimmedName || '尚未填写门店名称'}
        </p>
        <p className="mt-1 text-xs text-fg-subtle">失焦后校验必填项，留空会展示错误提示。</p>
      </div>
    </div>
  )
}
