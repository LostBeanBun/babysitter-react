'use client'

import { useTranslation } from 'react-i18next'
import CountUp from '@/components/common/CountUp'
import { formatDuration, formatPercentChange } from '@/utils/format'
import type { ComparisonResult } from '@/services/stats'
import s from './CompareCard.module.css'

/**
 * 统计页「对比」卡片：当前周期与上一周期的指标对比（数值 / 变化百分比 / 上一周期值）。
 */
export default function CompareCard({
  comparisons,
  rangeLabel,
}: {
  comparisons: ComparisonResult[]
  rangeLabel: string
}) {
  const { t } = useTranslation()

  function formatMetricValue(key: string, value: number): string {
    if (key === 'sleepMs') return formatDuration(value)
    if (
      key === 'totalMilkAmount' ||
      key === 'breastMilkAmount' ||
      key === 'formulaAmount' ||
      key === 'pumpAmount'
    ) {
      return `${Math.round(value)} ml`
    }
    return t('common.times', { n: Math.round(value) })
  }

  function formatComparisonValue(c: ComparisonResult, value: number): string {
    return formatMetricValue(c.key, value)
  }

  /** 对比行文案：上一周期 → 当前周期（睡眠时长等长文本换行展示，title 挂完整文案） */
  function compareChangeText(c: ComparisonResult): string {
    return `${formatComparisonValue(c, c.previous)} → ${formatComparisonValue(c, c.current)}`
  }

  return (
    <div className={`card ${s['overview-card']}`}>
      <span className={s['overview-sub']}>{t('stats.compareSub', { range: rangeLabel })}</span>
      <div className={s['compare-grid']}>
        {comparisons.map((c) => (
          <div key={c.key} className={s['compare-item']}>
            <p className={s['compare-label']}>{t(c.label)}</p>
            <p className={s['compare-value']}>
              <CountUp value={c.current} format={(n) => formatComparisonValue(c, n)} />
            </p>
            <div className={s['compare-change-row']}>
              <span
                className={`${s['compare-change']} ${
                  c.change === null ? s.none : c.change >= 0 ? s.up : s.down
                }`}
              >
                {c.change === null ? '—' : formatPercentChange(c.change)}
              </span>
              <span className={s['compare-prev']} title={compareChangeText(c)}>
                {compareChangeText(c)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
