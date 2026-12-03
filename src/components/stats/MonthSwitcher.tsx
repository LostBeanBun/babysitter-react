'use client'

/**
 * 月报月份切换：上一月 / 当前月份标签 / 下一月（当月禁用）+ 回到本月。
 */
import { useTranslation } from 'react-i18next'
import s from './MonthSwitcher.module.css'

export interface MonthSwitcherProps {
  /** 已格式化的月份标签（如「2026年12月」） */
  monthLabel: string
  /** 当前是否为本月：为本月时下一月按钮禁用并隐藏「回到本月」 */
  isCurrentMonth: boolean
  onPrev: () => void
  onNext: () => void
  onBack: () => void
}

export default function MonthSwitcher({
  monthLabel,
  isCurrentMonth,
  onPrev,
  onNext,
  onBack,
}: MonthSwitcherProps) {
  const { t } = useTranslation()

  return (
    <div className={s['month-switch']}>
      <button
        className={s['month-nav']}
        type="button"
        aria-label={t('stats.monthly.prevMonth')}
        onClick={onPrev}
      >
        ‹
      </button>
      <span className={s['month-label']}>{monthLabel}</span>
      <button
        className={s['month-nav']}
        type="button"
        aria-label={t('stats.monthly.nextMonth')}
        disabled={isCurrentMonth}
        onClick={onNext}
      >
        ›
      </button>
      {!isCurrentMonth && (
        <button className={s['month-back']} type="button" onClick={onBack}>
          {t('stats.monthly.backToCurrent')}
        </button>
      )}
    </div>
  )
}
