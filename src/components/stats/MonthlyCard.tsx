'use client'

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import MonthSwitcher from '@/components/stats/MonthSwitcher'
import MonthlyReportBody from '@/components/stats/MonthlyReportBody'
import { buildCareInsights, buildGrowthVelocity, buildMonthlyReport, monthRange } from '@/services/monthlyReport'
import { useDst } from '@/hooks/useDst'
import type { RecordDatasets } from '@/services/stats'
import { formatDuration, formatAmount } from '@/utils/format'
import type { Baby, GrowthRecord } from '@/types'
import s from './MonthlyCard.module.css'

/**
 * 统计页「月报」卡片：自然月汇总、上月日均对比、照护洞察、成长速度与打印。
 */
export default function MonthlyCard({
  datasets,
  growths,
  activeBaby,
  now,
  monthOffset,
  onMonthOffsetChange,
}: {
  datasets: RecordDatasets
  growths: GrowthRecord[]
  activeBaby?: Baby | null
  now: number
  monthOffset: number
  onMonthOffsetChange: (value: number) => void
}) {
  const { t } = useTranslation()
  const dst = useDst()

  const month = useMemo(() => monthRange(now, monthOffset, dst), [now, monthOffset, dst])
  const monthly = useMemo(
    () => buildMonthlyReport(datasets, growths, month, now, dst),
    [datasets, growths, month, now, dst],
  )
  const monthlyCurrent = monthly.current
  const careInsights = useMemo(
    () => buildCareInsights(datasets, month.start, month.end, now, monthlyCurrent, dst),
    [datasets, month, now, monthlyCurrent, dst],
  )
  const growthVelocity = useMemo(() => buildGrowthVelocity(growths, activeBaby ?? undefined), [growths, activeBaby])

  const monthDays = Math.max(1, monthly.current.dayCount)

  function monthLabelOf(start: number): string {
    const d = new Date(start)
    return t('stats.monthly.label', { year: d.getFullYear(), month: d.getMonth() + 1 })
  }

  const monthLabel = monthLabelOf(month.start)
  const previousMonthLabel = monthLabelOf(monthly.previousRange.start)

  const monthSummaryItems = useMemo(() => {
    const agg = monthly.current
    const daysCount = monthDays
    const daily = (value: string) => t('common.daily', { value })
    const times = (n: number) => t('common.times', { n: Math.round(n) })
    return [
      {
        label: t('stats.summary.totalMilk'),
        num: agg.totalMilkAmount,
        format: (n: number) => formatAmount(n),
        sub: daily(formatAmount(agg.totalMilkAmount / daysCount)),
      },
      {
        label: t('stats.summary.feedCount'),
        num: agg.feedCount,
        format: (n: number) => times(n),
        sub: daily(t('common.times', { n: (agg.feedCount / daysCount).toFixed(1) })),
      },
      {
        label: t('stats.summary.sleepMs'),
        num: agg.sleepMs,
        format: (n: number) => formatDuration(n),
        sub: daily(formatDuration(agg.sleepMs / daysCount)),
      },
      {
        label: t('stats.summary.diaper'),
        num: agg.diaperCount,
        format: (n: number) => times(n),
        sub: daily(t('common.times', { n: (agg.diaperCount / daysCount).toFixed(1) })),
      },
      {
        label: t('stats.summary.pumpAmount'),
        num: agg.pumpAmount,
        format: (n: number) => formatAmount(n),
        sub: daily(formatAmount(agg.pumpAmount / daysCount)),
      },
      {
        label: t('stats.summary.growthRecords'),
        num: monthly.growthCount,
        format: (n: number) => t('common.records', { n: Math.round(n) }),
        sub: monthLabel,
      },
    ]
  }, [monthly, monthDays, monthLabel, t])

  /** 18:00 起的平均分钟数 → HH:MM */
  function bedtimeText(minutes: number): string {
    const total = 18 * 60 + minutes
    const h = Math.floor(total / 60) % 24
    const m = total % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }

  const careInsightRows = useMemo(() => {
    const c = careInsights
    const rows: { key: string; icon: string; text: string }[] = []
    if (c.sleep) {
      rows.push({
        key: 'sleep',
        icon: '😴',
        text: t('stats.monthly.insightSleep', { duration: formatDuration(c.sleep.avgDailyMs) }),
      })
      if (c.sleep.avgBedtimeMinutes != null) {
        rows.push({
          key: 'bedtime',
          icon: '🌙',
          text: t('stats.monthly.insightBedtime', { time: bedtimeText(c.sleep.avgBedtimeMinutes) }),
        })
      }
      if (c.sleep.nightWakes > 0) {
        rows.push({
          key: 'wakes',
          icon: '👀',
          text: t('stats.monthly.insightNightWakes', { n: c.sleep.nightWakes }),
        })
      }
    }
    if (c.feed) {
      if (c.feed.avgIntervalMs != null) {
        rows.push({
          key: 'interval',
          icon: '🍼',
          text: t('stats.monthly.insightFeedInterval', { duration: formatDuration(c.feed.avgIntervalMs) }),
        })
      }
      rows.push({
        key: 'amount',
        icon: '🥛',
        text: t('stats.monthly.insightFeedAmount', { amount: formatAmount(c.feed.avgDailyAmount) }),
      })
    }
    if (c.diaper) {
      rows.push({
        key: 'diaper',
        icon: '🧷',
        text: t('stats.monthly.insightDiaper', { n: c.diaper.avgDailyCount.toFixed(1) }),
      })
      if (c.diaper.wetShare != null) {
        rows.push({
          key: 'wet',
          icon: '💧',
          text: t('stats.monthly.insightDiaperWet', { percent: Math.round(c.diaper.wetShare * 100) }),
        })
      }
    }
    return rows
  }, [careInsights, t])

  return (
    <div className={`card ${s['overview-card']}`}>
      <MonthSwitcher
        monthLabel={monthLabel}
        isCurrentMonth={monthOffset >= 0}
        onPrev={() => onMonthOffsetChange(monthOffset - 1)}
        onNext={() => onMonthOffsetChange(monthOffset + 1)}
        onBack={() => onMonthOffsetChange(0)}
      />

      {monthly.hasData ? (
        <MonthlyReportBody
          monthDays={monthDays}
          summaryItems={monthSummaryItems}
          rows={monthly.rows}
          previousLabel={previousMonthLabel}
          careRows={careInsightRows}
          velocity={growthVelocity}
        />
      ) : (
        <p className={s['note-text']}>{t('stats.monthly.noData')}</p>
      )}
    </div>
  )
}
