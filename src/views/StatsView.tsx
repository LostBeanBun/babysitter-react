'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { useRecordsLive } from '@/hooks/useRecordsLive'
import { useNow } from '@/hooks/useNow'
import PageHeader from '@/components/common/PageHeader'
import CompareCard from '@/components/stats/CompareCard'
import SummaryCard from '@/components/stats/SummaryCard'
import TrendCard from '@/components/stats/TrendCard'
import MonthlyCard from '@/components/stats/MonthlyCard'
import { useBabies } from '@/stores/baby'
import {
  buildDailySeries,
  aggregateRange,
  compareRanges,
  earliestRecordStart,
  shiftDays,
  sumDays,
  RANGE_PRESETS,
  type DayAggregate,
  type ComparisonResult,
  type RecordDatasets,
} from '@/services/stats'
import { useDst } from '@/hooks/useDst'
import { dayRange, startOfDay } from '@/utils/format'
import { buildRangeInsight, type InsightItem } from '@/services/insights'
import type {
  Feeding,
  DiaperChange,
  Pumping,
  Sleep,
  GrowthRecord,
  SolidFood,
  Medication,
  Temperature,
} from '@/types'
import s from './StatsView.module.css'

export default function StatsView() {
  const { t } = useTranslation()
  const { activeBabyId, activeBaby } = useBabies()

  useEffect(() => {
    document.title = `${t('nav.stats')} · ${t('app.name')}`
  }, [t])

  const now = useNow()
  /** 冬夏令时适配：切换后范围起止与每日分桶按本地自然日重算 */
  const dst = useDst()

  // 时间范围选择（默认近 7 天：单看今天样本太少，趋势/对比更需要一段区间）
  const [rangeKey, setRangeKey] = useState('7d')
  const range = RANGE_PRESETS.find((p) => p.key === rangeKey) ?? RANGE_PRESETS[1]!

  // 概览 tab：对比 / 汇总 / 月报
  const [activeView, setActiveView] = useState<'summary' | 'trend' | 'compare' | 'monthly'>('summary')
  /** 月报偏移：0 = 本月，-1 = 上月 */
  const [monthOffset, setMonthOffset] = useState(0)

  // —— 数据查询（按当前宝宝，全局表缓存跨视图共享）——
  const feedingsResult = useRecordsLive('feedings', activeBabyId)
  const feedings = useMemo(() => feedingsResult ?? [], [feedingsResult])

  const diapersResult = useRecordsLive('diapers', activeBabyId)
  const diapers = useMemo(() => diapersResult ?? [], [diapersResult])

  const pumpingsResult = useRecordsLive('pumpings', activeBabyId)
  const pumpings = useMemo(() => pumpingsResult ?? [], [pumpingsResult])

  const sleepsResult = useRecordsLive('sleeps', activeBabyId)
  const sleeps = useMemo(() => sleepsResult ?? [], [sleepsResult])

  const growthsResult = useRecordsLive('growths', activeBabyId)
  const growths = useMemo(() => growthsResult ?? [], [growthsResult])

  const solidFoodsResult = useRecordsLive('solidFoods', activeBabyId)
  const solidFoods = useMemo(() => solidFoodsResult ?? [], [solidFoodsResult])

  const medicationsResult = useRecordsLive('medications', activeBabyId)
  const medications = useMemo(() => medicationsResult ?? [], [medicationsResult])

  const temperaturesResult = useRecordsLive('temperatures', activeBabyId)
  const temperatures = useMemo(() => temperaturesResult ?? [], [temperaturesResult])

  // 统计用记录数据集（与 Vue 端共享同一份 stats 签名）
  const datasets = useMemo<RecordDatasets>(
    () => ({ feedings, diapers, pumpings, sleeps, solidFoods, medications, temperatures }),
    [feedings, diapers, pumpings, sleeps, solidFoods, medications, temperatures],
  )

  // “全部”按实际最早记录收窄（服务层 earliestRecordStart 钳制），避免从 1970 起逐日建桶导致日均失真
  const allDataStart = useMemo(
    () => (rangeKey === 'all' ? earliestRecordStart(datasets, growths.map((g) => g.date)) : null),
    [rangeKey, datasets, growths],
  )

  const rangeStart = useMemo(() => {
    if (rangeKey === 'all') return allDataStart ?? shiftDays(startOfDay(now), -30, dst)
    return range.getRange(now, dst)[0]
  }, [rangeKey, allDataStart, range, now, dst])

  const rangeEnd = useMemo(() => {
    if (rangeKey === 'all') return dayRange(startOfDay(now), dst)[1]
    return range.getRange(now, dst)[1]
  }, [rangeKey, range, now, dst])

  // 每日序列（趋势图数据）
  const days = useMemo<DayAggregate[]>(
    () => buildDailySeries(datasets, rangeStart, rangeEnd, now, dst),
    [datasets, rangeStart, rangeEnd, now, dst],
  )

  // 当前区间 vs 上一等长区间（对比）
  const previousStart = useMemo(
    () => (dst && days.length > 0 ? shiftDays(rangeStart, -days.length, true) : rangeStart - (rangeEnd - rangeStart)),
    [dst, days.length, rangeStart, rangeEnd],
  )
  const currentAgg = useMemo(() => sumDays(days), [days])
  const previousAgg = useMemo(
    () => aggregateRange(datasets, previousStart, rangeStart, now, dst),
    [datasets, previousStart, rangeStart, now, dst],
  )
  const comparisons = useMemo<ComparisonResult[]>(() => compareRanges(currentAgg, previousAgg), [currentAgg, previousAgg])

  const rangeLabel = t(range.label)

  return (
    <div className="page stats-page">
      <PageHeader />

      {/* 时间范围 */}
      <div className={s['range-select-row']}>
        <label className={s['range-select-label']} htmlFor="range-select">
          {t('stats.rangeLabel')}
        </label>
        <select
          id="range-select"
          value={rangeKey}
          className={`form-input ${s['range-select']}`}
          onChange={(e) => setRangeKey(e.target.value)}
        >
          {RANGE_PRESETS.map((p) => (
            <option key={p.key} value={p.key}>
              {t(p.label)}
            </option>
          ))}
        </select>
      </div>

      {/* 页面级视图切换：总览 / 趋势 / 对比 */}
      <div className={`${s['overview-tabs']} page-tabs`} role="tablist">
        <button
          className={activeView === 'summary' ? `${s['overview-tab']} ${s.active}` : s['overview-tab']}
          role="tab"
          aria-selected={activeView === 'summary'}
          onClick={() => setActiveView('summary')}
        >
          {t('stats.tabSummary')}
        </button>
        <button
          className={activeView === 'trend' ? `${s['overview-tab']} ${s.active}` : s['overview-tab']}
          role="tab"
          aria-selected={activeView === 'trend'}
          onClick={() => setActiveView('trend')}
        >
          {t('stats.tabTrend')}
        </button>
        <button
          className={activeView === 'compare' ? `${s['overview-tab']} ${s.active}` : s['overview-tab']}
          role="tab"
          aria-selected={activeView === 'compare'}
          onClick={() => setActiveView('compare')}
        >
          {t('stats.tabCompare')}
        </button>
        <button
          className={activeView === 'monthly' ? `${s['overview-tab']} ${s.active}` : s['overview-tab']}
          role="tab"
          aria-selected={activeView === 'monthly'}
          onClick={() => setActiveView('monthly')}
        >
          {t('stats.tabMonthly')}
        </button>
      </div>

      {/* 总览：区间汇总 */}
      {activeView === 'summary' && (
        <SummaryCard
          datasets={datasets}
          aggregate={currentAgg}
          rangeKey={rangeKey}
          rangeLabel={rangeLabel}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          now={now}
        />
      )}

      {/* 趋势：趋势图 + 成长曲线 */}
      {activeView === 'trend' && (
        <TrendCard
          days={days}
          rangeLabel={rangeLabel}
          babyName={activeBaby?.name ?? ''}
          gender={activeBaby?.gender}
          birthDate={activeBaby?.birthDate}
          records={growths}
        />
      )}

      {/* 对比：与上一周期对比 */}
      {activeView === 'compare' && <CompareCard comparisons={comparisons} rangeLabel={rangeLabel} />}

      {/* 月报：自然月汇总 + 上月日均对比 + 照护洞察 + 成长速度 */}
      {activeView === 'monthly' && (
        <MonthlyCard
          datasets={datasets}
          growths={growths}
          activeBaby={activeBaby}
          now={now}
          monthOffset={monthOffset}
          onMonthOffsetChange={setMonthOffset}
        />
      )}
    </div>
  )
}
