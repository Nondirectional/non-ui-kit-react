# Spec Index

> 指针，不是目标：这里只登记"写代码前该读什么、提交前该查什么"，规范正文在各文件里。
> 项目规范随任务进行用 nonllis-update-spec 逐次沉淀到本目录。

---

## Pre-Development Checklist

写代码前按改动路径阅读。

- `docs/**`、`.github/workflows/pages.yml` → [组件文档站](component-docs.md)。记录本地组件接入、示例页面登记及 GitHub Pages 发布。
- `src/theme/**`、`src/tokens.css`、`src/index.ts` → [主题配色](theme-palettes.md)。记录明暗模式、配色持久化、首屏恢复和焦点令牌。
- `src/components/ui/DataTable*.tsx`、`docs/src/examples/DataTableExample.tsx` → [DataTable 契约](data-table.md)。记录受控与本地模式、分页边界及类型兼容。
- `src/components/ui/DatePicker.tsx`、`src/components/ui/DateTimePicker.tsx`、`src/utils/date*.ts` → [DatePicker 契约](date-picker.md)。记录单日兼容边界、ARIA/键盘不变量、range/multiple 状态机与 Matcher 语义。
- `src/components/ui/FileUpload.tsx`、`src/components/ui/FileUpload.test.tsx`、`docs/src/examples/FileUploadExample.tsx` → [FileUpload 契约](file-upload.md)。记录文件拖放拦截与 dropEffect 边界、accept/数量/重置与原生表单限制、无障碍与窄屏约束。

---

## Quality Check

- 改动配色、预加载或换肤入口时，按 [主题配色](theme-palettes.md) 验证首屏恢复、弹层继承、键盘焦点和对比度。
- 改动文件选择/拖拽逻辑时，按 [FileUpload 契约](file-upload.md) 核对非文件拖放不被吞掉、reject 态 `dropEffect='copy'`、`input.value` 重置与 `FormData` 边界。
