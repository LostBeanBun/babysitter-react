'use client'

/**
 * 悬浮计时球：图标、类别、开始时间与呼吸波纹，位置由父级计算。
 * 拖拽相关手势原样抛出，交互逻辑仍由 FloatingTimer 统一处理。
 */
import s from './FloatingBall.module.css'

export interface FloatingBallProps {
  icon: string
  label: string
  /** 已格式化的开始时间 */
  time: string
  posX: number
  posY: number
  color: string
  bg: string
  /** 拖拽中：关闭毛玻璃降低每帧重绘开销 */
  dragging?: boolean
  /** 离场幽灵：播放缩小淡出 */
  leaving?: boolean
  onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void
  onPointerMove?: (event: React.PointerEvent<HTMLDivElement>) => void
  onPointerUp?: (event: React.PointerEvent<HTMLDivElement>) => void
  onPointerCancel?: (event: React.PointerEvent<HTMLDivElement>) => void
  onClick?: () => void
}

export default function FloatingBall({
  icon,
  label,
  time,
  posX,
  posY,
  color,
  bg,
  dragging,
  leaving,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClick,
}: FloatingBallProps) {
  const classes = [s['floating-ball']]
  if (dragging) classes.push(s.dragging)
  if (leaving) classes.push(s.leaving)

  return (
    <div
      className={classes.join(' ')}
      style={
        {
          top: posY + 'px',
          left: posX + 'px',
          '--ball-color': color,
          '--ball-bg': bg,
        } as React.CSSProperties
      }
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
    >
      <span className={s['fb-icon']}>{icon}</span>
      <div className={s['fb-body']}>
        <span className={s['fb-label']}>{label}</span>
        <span className={s['fb-time']}>{time}</span>
      </div>
      <div className={s['fb-pulse']} />
    </div>
  )
}
