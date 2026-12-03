'use client'

/**
 * 提醒开关行：标题 + 说明 + 右侧开关，点击开关触发 onToggle。
 */
import s from './ReminderToggle.module.css'

export interface ReminderToggleProps {
  title: string
  sub: string
  enabled: boolean
  onToggle: () => void
}

export default function ReminderToggle({ title, sub, enabled, onToggle }: ReminderToggleProps) {
  return (
    <div className={s['reminder-row']}>
      <div className={s['reminder-info']}>
        <p className={s['reminder-title']}>{title}</p>
        <p className={s['reminder-sub']}>{sub}</p>
      </div>
      <button
        className={`${s.switch} ${enabled ? s.on : ''}`}
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
      >
        <span className={s['switch-knob']} />
      </button>
    </div>
  )
}
