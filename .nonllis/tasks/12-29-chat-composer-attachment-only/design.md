# 纯附件提交

ChatComposerProps 增加 hasAttachments?: boolean，默认 false。由调用方表达是否有可发送的附件，例如 hasAttachments={attachments.length > 0}。attachments 是 ReactNode，示例中列表清空后仍保留添加按钮，无法据此推断附件是否存在。

统一计算 text = value.trim() 和 canSubmit = !disabled && (text.length > 0 || hasAttachments)。发送按钮和 Enter 共用判断。busy 时按钮仍用于停止，Enter 仍交给调用方处理。保留原有 Shift+Enter 和输入法保护。

onSubmit(text: string) 签名不变，显式启用后可收到空串。调用方从自身状态读取附件并决定何时清空。未传新属性的用法继续拦截空白提交。
