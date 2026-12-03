'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import CountUp from '@/components/common/CountUp'
import { useBabies } from '@/stores/baby'
import { useRecordsLive } from '@/hooks/useRecordsLive'
import { buildRangeInsight, type InsightItem } from '@/services/insights'
import type { RangeAggregate, RecordDatasets } from '@/services/stats'
import {
  exportReportPng,
  buildReportBlob,
  type ReportData,
  type ReportGrowthRow,
  type ReportMetric,
} from '@/services/report'
import { canShareReportPng, shareOrDownloadReport } from '@/services/reportShare'
import { whoData, type WhoField } from '@/constants/whoGrowth'
import { ageInMonths } from '@/utils/age'
import { estimatePercentile, percentileBand } from '@/utils/growthPercentile'
import { formatDuration, formatAmount, formatDate } from '@/utils/format'
import { toast } from '@/stores/toast'
import type { GrowthRecord } from '@/types'
import s from './SummaryCard.module.css'

/** 分享能力不会在运行中变化：订阅函数保持稳定空实现 */
const subscribeShareSupport = () => () => {}
/** 静态导出时服务端没有 navigator，固定按「不支持分享」渲染 */
const serverShareSupported = () => false
/** 探测一次后缓存，避免每次渲染都构造探路 File */
let shareSupport: boolean | undefined
const getShareSupport = () => (shareSupport ??= canShareReportPng())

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
  const { activeBabyId, activeBaby } = useBabies()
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
    () => (rangeKey === 'all' ? null : buildRangeInsight(datasets, rangeStart, rangeEnd, now)),
    [rangeKey, datasets, rangeStart, rangeEnd, now],
  )

  function insightText(item: InsightItem): string {
    if (item.change == null || item.tone === 'steady') return t(`stats.insights.${item.key}.steady`)
    return t(`stats.insights.${item.key}.${item.tone}`, { percent: Math.abs(Math.round(item.change)) })
  }

  // —— P1-4 儿保报告导出 ——
  const [reportBusy, setReportBusy] = useState(false)
  /** 分享能力仅在支持分享文件时显示按钮；服务端快照固定 false，避免静态导出水合不一致 */
  const shareSupported = useSyncExternalStore(subscribeShareSupport, getShareSupport, serverShareSupported)

  const reportMetrics = useMemo<ReportMetric[]>(() => {
    const agg = aggregate
    const daysCount = summaryDays
    return [
      {
        label: t('stats.summary.totalMilk'),
        value: formatAmount(agg.totalMilkAmount),
        sub: t('common.daily', { value: formatAmount(agg.totalMilkAmount / daysCount) }),
      },
      {
        label: t('stats.summary.feedCount'),
        value: t('common.times', { n: agg.feedCount }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.feedCount / daysCount).toFixed(1) }) }),
      },
      {
        label: t('stats.summary.sleepMs'),
        value: formatDuration(agg.sleepMs),
        sub: t('common.daily', { value: formatDuration(agg.sleepMs / daysCount) }),
      },
      {
        label: t('stats.summary.diaper'),
        value: t('common.times', { n: agg.diaperCount }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.diaperCount / daysCount).toFixed(1) }) }),
      },
      {
        label: t('stats.summary.pumpAmount'),
        value: formatAmount(agg.pumpAmount),
        sub: t('common.daily', { value: formatAmount(agg.pumpAmount / daysCount) }),
      },
      {
        label: t('stats.summary.breastCount'),
        value: t('common.times', { n: agg.breastCount }),
        sub: t('common.daily', { value: t('common.times', { n: (agg.breastCount / daysCount).toFixed(1) }) }),
      },
    ]
  }, [aggregate, summaryDays, t])

  /** 最新一次体重/身高/头围 + WHO 百分位，供报告使用 */
  const reportGrowthRows = useMemo<ReportGrowthRow[]>(() => {
    if (!activeBaby?.birthDate) return []
    const who = whoData(activeBaby.gender)
    const rows: ReportGrowthRow[] = []
    const entries: {
      field: WhoField
      label: string
      unit: string
      pick: (g: GrowthRecord) => number | undefined
    }[] = [
      { field: 'weight', label: t('stats.babyWeight'), unit: 'kg', pick: (g) => g.weight },
      { field: 'length', label: t('stats.babyHeight'), unit: 'cm', pick: (g) => g.height },
      { field: 'hc', label: t('stats.babyHead'), unit: 'cm', pick: (g) => g.headCircumference },
    ]

    for (const e of entries) {
      const latest = [...growths]
        .filter((g) => e.pick(g) != null)
        .sort((a, b) => b.date - a.date)[0]
      if (!latest) continue
      const value = e.pick(latest)!
      const p = estimatePercentile(who, ageInMonths(activeBaby.birthDate, latest.date), e.field, value)
      const band = percentileBand(p)
      rows.push({
        label: e.label,
        value: `${value.toFixed(1)} ${e.unit}`,
        percentile: p,
        band: t(`stats.bands.${band}`),
        tone: band === 'normal' ? 'normal' : 'attention',
      })
    }
    return rows
  }, [activeBaby, growths, t])

  /** 报告内容（导出与分享共用，避免两条路径文案/数据不一致） */
  function reportData(): ReportData {
    const babyLine = activeBaby
      ? activeBaby.birthDate
        ? `${activeBaby.name} · ${t('settings.ageMonths', {
            n: Math.floor(ageInMonths(activeBaby.birthDate, now)),
          })}`
        : activeBaby.name
      : t('common.baby')
    return {
      title: t('stats.report.title'),
      babyLine,
      rangeLine: `${rangeLabel} · ${formatDate(rangeStart)} ~ ${formatDate(rangeEnd - 1)}`,
      generatedLine: t('stats.report.generatedAt', { date: formatDate(now) }),
      metrics: reportMetrics,
      growthTitle: t('stats.report.growthTitle'),
      growthRows: reportGrowthRows,
      noGrowth: t('stats.report.noGrowth'),
      disclaimer: t('stats.report.disclaimer'),
      footer: t('stats.report.footer'),
    }
  }

  function reportFilename(): string {
    return `babysitter-report-${formatDate(now)}.png`
  }

  async function handleExportReport() {
    if (reportBusy) return
    setReportBusy(true)
    try {
      await exportReportPng(reportData(), reportFilename())
      toast(t('stats.report.exported'), 'success', { duration: 4000 })
    } catch {
      toast(t('stats.report.failed'), 'error')
    } finally {
      setReportBusy(false)
    }
  }

  async function handleShareReport() {
    if (reportBusy) return
    setReportBusy(true)
    try {
      const outcome = await shareOrDownloadReport(await buildReportBlob(reportData()), reportFilename(), {
        title: t('stats.report.title'),
        text: t('stats.report.footer'),
      })
      // 用户主动取消不提示；回退下载时提示导出成功
      if (outcome === 'shared') toast(t('stats.report.shared'), 'success', { duration: 4000 })
      else if (outcome === 'downloaded') toast(t('stats.report.exported'), 'success', { duration: 4000 })
    } catch {
      toast(t('stats.report.failed'), 'error')
    } finally {
      setReportBusy(false)
    }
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
      <button
        className={`btn btn-outline btn-block ${s['report-btn']}`}
        disabled={reportBusy}
        onClick={handleExportReport}
      >
        {reportBusy ? t('common.exporting') : t('stats.exportReport')}
      </button>
      {shareSupported && (
        <button
          className={`btn btn-outline btn-block ${s['report-btn']}`}
          disabled={reportBusy}
          onClick={handleShareReport}
        >
          {reportBusy ? t('common.exporting') : t('stats.shareReport')}
        </button>
      )}
    </div>
  )
}
