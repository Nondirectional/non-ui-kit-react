# Toast 位置与手势

ToastProvider 增加可选 position 和 swipeToDismiss。公开 ToastPosition 联合类型为 top-left、top-center、top-right、bottom-left、bottom-center、bottom-right。默认 top-center 和 true。useToast、ToastOptions、toast.promise 签名不变。沿用单栈和稳定 ID，避免切换位置重建计时器及同一窄屏多栈重叠。顶部向下展开，底部镜像布局，适配安全区。

采用 Pointer Events 处理主指针，保留 touch-action: pan-y 和缩放能力。左右均可滑走，避免与纵向滚动竞争。排除交互控件，区分轻点、横拖与纵向移动。水平位移达到 45px 或至少 16px 且速度达到 0.5px/ms 才关闭。未达阈值、失去捕获或取消时复位，抑制拖动后的合成点击。拖动暂停计时，与原有暂停原因叠加。退场复用既有关闭逻辑，减少动态效果时直接完成。
