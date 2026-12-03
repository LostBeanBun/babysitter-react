'use client'

/**
 * 今日照护单行：图标 + 类别、主数值、提示与补充信息，整行可点击新增记录。
 */
import s from './CareRow.module.css'

export interface CareRowProps {
  icon: string
  /** 图标底色：喂养 / 睡眠 / 尿布 */
  tone: 'feed' | 'sleep' | 'diaper'
  label: string
  value: string
  hint: string
  /** 不传时不渲染补充行 */
  meta?: string
  /** 计时进行中：主数值用主题色 */
  live?: boolean
  /** 超过参考间隔：主数值用警示色 */
  attention?: boolean
  onSelect: () => void
}

export default function CareRow({
  icon,
  tone,
  label,
  value,
  hint,
  meta,
  live,
  attention,
  onSelect,
}: CareRowProps) {
  const valueClass = [
    s['care-value'],
    live ? s['care-value--live'] : '',
    attention ? s['care-value--attention'] : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type="button" className={s['care-row']} onClick={onSelect}>
      <span className={s['care-lead']}>
        <span className={`${s['care-icon']} ${s[`care-icon--${tone}`]}`} aria-hidden="true">
          {icon}
        </span>
        <span className={s['care-label']}>{label}</span>
      </span>
      <span className={s['care-body']}>
        <span className={valueClass}>{value}</span>
        <span className={s['care-hint']}>{hint}</span>
        {meta !== undefined && <span className={s['care-meta']}>{meta}</span>}
      </span>
      <span className={s['care-chevron']} aria-hidden="true">
        ›
      </span>
    </button>
  )
}
