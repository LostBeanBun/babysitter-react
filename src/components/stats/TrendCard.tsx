'use client'

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import ChartCard from '@/components/charts/ChartCard'
import GrowthCurveCharts from '@/components/charts/GrowthCurveCharts'
import { useChartTheme } from '@/hooks/useChartTheme'
import {
  milkTrendOption,
  sleepTrendOption,
  diaperTrendOption,
  pumpTrendOption,
  temperatureTrendOption,
} from '@/services/chartOptions'
import type { DayAggregate } from '@/services/stats'
import type { BabyGender, GrowthRecord } from '@/types'
import s from './TrendCard.module.css'

/** y 轴刻度缩写（纯函数，组件外定义避免每次渲染产生新引用） */
const yFormatter = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))

/**
 * 统计页「趋势」卡片：5 张趋势图、成长曲线与数据说明。
 */
export default function TrendCard({
  days,
  rangeLabel,
  babyName,
  gender,
  birthDate,
  records,
}: {
  days: DayAggregate[]
  rangeLabel: string
  babyName: string
  gender?: BabyGender
  birthDate?: string
  records: GrowthRecord[]
}) {
  const { t } = useTranslation()
  const { axisColor, axisLineColor, splitLineColor } = useChartTheme()

  const chartTheme = useMemo(
    () => ({ axisColor, axisLineColor, splitLineColor }),
    [axisColor, axisLineColor, splitLineColor],
  )
  const xLabels = useMemo(() => days.map((d) => d.date.slice(5).replace('-', '/')), [days])
  const trendArgs = useMemo(
    () => ({ days, xLabels, theme: chartTheme, t, yFormatter }),
    [days, xLabels, chartTheme, t],
  )

  const milkOption = useMemo(() => milkTrendOption(trendArgs), [trendArgs])
  const sleepOption = useMemo(() => sleepTrendOption(trendArgs), [trendArgs])
  const diaperOption = useMemo(() => diaperTrendOption(trendArgs), [trendArgs])
  const pumpOption = useMemo(() => pumpTrendOption(trendArgs), [trendArgs])
  const temperatureOption = useMemo(() => temperatureTrendOption(trendArgs), [trendArgs])

  return (
    <>
      <div className={s['trend-grid']}>
        <ChartCard
          title={t('stats.charts.milkTitle')}
          subtitle={`${rangeLabel} · ${t('stats.charts.milkSub')}`}
          option={milkOption}
        />
        <ChartCard title={t('stats.charts.sleepTitle')} subtitle={rangeLabel} option={sleepOption} />
        <ChartCard
          title={t('stats.charts.diaperTitle')}
          subtitle={`${rangeLabel} · ${t('stats.charts.diaperSub')}`}
          option={diaperOption}
        />
        <ChartCard title={t('stats.charts.pumpTitle')} subtitle={rangeLabel} option={pumpOption} />
        <ChartCard
          title={t('stats.charts.temperatureTitle')}
          subtitle={`${rangeLabel} · ${t('stats.charts.temperatureSub')}`}
          option={temperatureOption}
        />
      </div>

      {/* 成长曲线 */}
      <p className="section-title">{t('stats.growthSection')}</p>
      <GrowthCurveCharts babyName={babyName} gender={gender} birthDate={birthDate} records={records} />

      <p className={s['note-text']}>{t('stats.noteText')}</p>
    </>
  )
}
