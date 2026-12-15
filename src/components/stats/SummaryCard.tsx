'use client'

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import CountUp from '@/components/common/CountUp'
import ReportActions from '@/components/stats/ReportActions'
import { useBabies } from '@/stores/baby'
import { useRecordsLive } from '@/hooks/useRecordsLive'
import { buildRangeInsight, type InsightItem } from '@/services/insights'
import { useDst } from '@/hooks/useDst'
import type { RangeAggregate, RecordDatasets } from '@/services/stats'
import { formatDuration, formatAmount } from '@/utils/format'
import s from './SummaryCard.module.css'

/**
 * 统计页「总览」卡片：区间小结、指标汇总与儿保报告导出 / 分享。
 */
export default function SummaryCard({
  datasets,
  aggregate,
  rangeKey,
  rangeLabel,
  rangeStart,
  rangeEnd,
  now,
}: {
  datasets: RecordDatasets
  aggregate: RangeAggregate
  rangeKey: string
  rangeLabel: string
  rangeStart: number
  rangeEnd: number
  now: number
}) {
  const { t } = useTranslation()
  const { activeBabyId } = useBabies()
  const dst = useDst()
  const growthsResult = useRecordsLive('growths', activeBabyId)
  const growths = useMemo(() => growthsResult ?? [], [growthsResult])

  // —— 区间汇总（周报/月报）——
  const summaryDays = Math.max(1, aggregate.dayCount)
  const rangeGrowthCount = growths.filter((g) => g.date >= rangeStart && g.date < rangeEnd).length

  const summaryItems = useMemo(() => {
    const agg = aggregate
    const daysCount = summaryDays
    return [
      {
        label: t('stats.summary.feedCount'),
        num: agg.feedCount,
        format: (n: number) => t('common.times', { n: Math.round(n) }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.feedCount / daysCount).toFixed(1) }) }),
      },
      {
        label: t('stats.summary.totalMilk'),
        num: agg.totalMilkAmount,
        format: (n: number) => formatAmount(n),
        sub: t('common.daily', { value: formatAmount(agg.totalMilkAmount / daysCount) }),
      },
      {
        label: t('stats.summary.breastCount'),
        num: agg.breastCount,
        format: (n: number) => t('common.times', { n: Math.round(n) }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.breastCount / daysCount).toFixed(1) }) }),
      },
      {
        label: t('stats.summary.sleepMs'),
        num: agg.sleepMs,
        format: (n: number) => formatDuration(n),
        sub: t('common.daily', { value: formatDuration(agg.sleepMs / daysCount) }),
      },
      {
        label: t('stats.summary.diaper'),
        num: agg.diaperCount,
        format: (n: number) => t('common.times', { n: Math.round(n) }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.diaperCount / daysCount).toFixed(1) }) }),
      },
      {
        label: t('stats.summary.pumpAmount'),
        num: agg.pumpAmount,
        format: (n: number) => formatAmount(n),
        sub: t('common.daily', { value: formatAmount(agg.pumpAmount / daysCount) }),
      },
      {
        label: t('stats.summary.growthRecords'),
        num: rangeGrowthCount,
        format: (n: number) => t('common.records', { n: Math.round(n) }),
        sub: rangeLabel,
      },
      {
        label: t('stats.summary.solidFood'),
        num: agg.solidFoodCount,
        format: (n: number) => t('common.times', { n: Math.round(n) }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.solidFoodCount / daysCount).toFixed(1) }) }),
      },
      {
        label: t('stats.summary.medication'),
        num: agg.medicationCount,
        format: (n: number) => t('common.times', { n: Math.round(n) }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.medicationCount / daysCount).toFixed(1) }) }),
      },
      {
        label: t('stats.summary.temperature'),
        num: agg.temperatureCount,
        format: (n: number) => t('common.times', { n: Math.round(n) }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.temperatureCount / daysCount).toFixed(1) }) }),
      },
    ]
     
  }, [aggregate, summaryDays, rangeGrowthCount, rangeLabel, t])

  // —— 区间小结：跟随所选时间范围（「全部」没有可比的上期，不展示）——
  const insight = useMemo(
    () => (rangeKey === 'all' ? null : buildRangeInsight(datasets, rangeStart, rangeEnd, now, dst)),
    [rangeKey, datasets, rangeStart, rangeEnd, now, dst],
  )

  function insightText(item: InsightItem): string {
    if (item.change == null || item.tone === 'steady') return t(`stats.insights.${item.key}.steady`)
    return t(`stats.insights.${item.key}.${item.tone}`, { percent: Math.abs(Math.round(item.change)) })
  }

  return (
    <div className={`card ${s['overview-card']}`}>
      <span className={s['overview-sub']}>{t('stats.summarySub', { n: summaryDays })}</span>
      {insight && insight.items.length > 0 && (
        <div className={s['insight-block']}>
          <p className={s['insight-title']}>
            {t('stats.insightTitle', { range: rangeLabel })}
            <span className={s['insight-sub']}>{t('stats.insightSub')}</span>
          </p>
          <ul className={s['insight-list']}>
            {insight.items.map((item) => (
              <li key={item.key} className={`${s['insight-item']} ${s[item.tone]}`}>
                <span className={s['insight-dot']} aria-hidden="true" />
                <span>{insightText(item)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className={s['summary-grid']}>
        {summaryItems.map((item) => (
          <div key={item.label} className={s['summary-item']}>
            <p className={s['summary-label']}>{item.label}</p>
            <p className={s['summary-value']}>
              <CountUp value={item.num} format={item.format} />
            </p>
            <p className={s['summary-sub']}>{item.sub}</p>
          </div>
        ))}
      </div>
      <ReportActions
        aggregate={aggregate}
        rangeLabel={rangeLabel}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        now={now}
      />
    </div>
  )
}
