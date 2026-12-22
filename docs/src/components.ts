import ButtonExample from './examples/ButtonExample'
import buttonSource from './examples/ButtonExample.tsx?raw'
import InputExample from './examples/InputExample'
import inputSource from './examples/InputExample.tsx?raw'
import SelectExample from './examples/SelectExample'
import selectSource from './examples/SelectExample.tsx?raw'
import AppDialogExample from './examples/AppDialogExample'
import appDialogSource from './examples/AppDialogExample.tsx?raw'
import DatePickerExample from './examples/DatePickerExample'
import datePickerSource from './examples/DatePickerExample.tsx?raw'
import DataTableExample from './examples/DataTableExample'
import dataTableSource from './examples/DataTableExample.tsx?raw'

export const groups = [
  {
    title: '基础',
    pages: [
      {
        slug: 'button',
        title: 'Button',
        description: '触发操作。通过不同样式区分主要动作、次要动作和危险操作。',
        Demo: ButtonExample,
        source: buttonSource,
      },
    ],
  },
  {
    title: '表单',
    pages: [
      {
        slug: 'input',
        title: 'Input',
        description: '接收单行内容，支持原生输入属性和受控值。',
        Demo: InputExample,
        source: inputSource,
      },
      {
        slug: 'select',
        title: 'Select',
        description: '从选项中选择一个值。选项较多时，可以开启搜索。',
        Demo: SelectExample,
        source: selectSource,
      },
      {
        slug: 'date-picker',
        title: 'DatePicker',
        description: '从日历选择日期，适合截止日期、排期和筛选条件。',
        Demo: DatePickerExample,
        source: datePickerSource,
      },
    ],
  },
  {
    title: '反馈',
    pages: [
      {
        slug: 'app-dialog',
        title: 'AppDialog',
        description: '在当前页面上打开对话框，用于补充信息或确认操作。',
        Demo: AppDialogExample,
        source: appDialogSource,
      },
    ],
  },
  {
    title: '数据展示',
    pages: [
      {
        slug: 'data-table',
        title: 'DataTable',
        description: '按列展示结构化数据。示例在页面中管理排序和分页。',
        Demo: DataTableExample,
        source: dataTableSource,
      },
    ],
  },
]

export const componentPages = groups.flatMap(({ pages }) => pages)

export function componentHref(slug: string) {
  return `#/components/${slug}`
}
