'use client'

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { EChartsOption } from 'echarts'
import GrowthConclusionCard, { type GrowthConclusionItem } from '@/components/charts/GrowthConclusionCard'
import GrowthMetricChart from '@/components/charts/GrowthMetricChart'
import WhoInfoModal from '@/components/charts/WhoInfoModal'
import { whoData, type WhoField } from '@/constants/whoGrowth'
import { ageInMonths } from '@/utils/age'
import { estimatePercentile, percentileBand } from '@/utils/growthPercentile'
import { useChartTheme } from '@/hooks/useChartTheme'
import { CHART_COLORS } from '@/constants'
import { startOfDay, addMonths } from '@/utils/format'
import type { BabyGender, GrowthRecord } from '@/types'
import { growthChartOption } from '@/services/chartOptions'
import s from './GrowthCurveCharts.module.css'

export interface GrowthCurveChartsProps {
  babyName: string
  gender?: BabyGender
  /** 出生日期 YYYY-MM-DD（缺失时不渲染成长曲线） */
  birthDate?: string
  /** 该宝宝的全部成长记录 */
  records: GrowthRecord[]
}

/** 空态图表配置 */
const emptyOption: EChartsOption = {
  grid: { top: 40 },
  xAxis: { type: 'value', axisLabel: { show: false } },
  yAxis: { type: 'value', axisLabel: { show: false } },
  series: [],
}

export default function GrowthCurveCharts({ babyName, gender, birthDate, records }: GrowthCurveChartsProps) {
  const { t } = useTranslation()
  const { axisColor, axisLineColor, splitLineColor, whoColors } = useChartTheme()

  /** WHO 生长曲线说明弹窗 */
  const [growthInfoOpen, setGrowthInfoOpen] = useState(false)

  const whoPoints = useMemo(() => whoData(gender), [gender])

  /** 按日合并：同一天多次测量取当天最后一条，曲线图以「日」为单位展示 */
  const growthRecords = useMemo(() => {
    const byDay = new Map<number, GrowthRecord>()
    const sorted = [...records].sort((a, b) => a.date - b.date)
    sorted.forEach((g) => byDay.set(startOfDay(g.date), g))
    return [...byDay.values()].sort((a, b) => a.date - b.date)
  }, [records])

  /** 有出生日期才能换算月龄/绘制参考线 */
  const hasBirthDate = Boolean(birthDate)

  /** 出生日 0 点时间戳（时间轴原点） */
  const birthTs = useMemo(() => (birthDate ? new Date(birthDate + 'T00:00:00').getTime() : 0), [birthDate])

  /** 月龄 → 日历日期时间戳（出生日 + n 个自然月，处理月末溢出） */
  function monthToTs(month: number): number {
    return addMonths(birthTs, Math.floor(month))
  }

  const weightPoints = useMemo(
    () => growthRecords.filter((g) => g.weight != null).map((g) => ({ ts: g.date, value: g.weight! })),
    [growthRecords],
  )
  const heightPoints = useMemo(
    () => growthRecords.filter((g) => g.height != null).map((g) => ({ ts: g.date, value: g.height! })),
    [growthRecords],
  )
  const hcPoints = useMemo(
    () =>
      growthRecords
        .filter((g) => g.headCircumference != null)
        .map((g) => ({ ts: g.date, value: g.headCircumference! })),
    [growthRecords],
  )

  /** 图表覆盖的最大月龄（至少 24 月） */
  const growthXMax = useMemo(() => {
    const months = [...weightPoints, ...heightPoints, ...hcPoints].map((p) => ageInMonths(birthDate!, p.ts))
    return Math.max(24, Math.ceil(Math.max(3, ...months)))
  }, [birthDate, weightPoints, heightPoints, hcPoints])

  const hasGrowthData = weightPoints.length > 0 || heightPoints.length > 0 || hcPoints.length > 0

  /** 时间轴范围：出生日 → max(参考曲线最大日期, 最后记录日期) */
  const growthXMin = birthTs
  const growthXMaxTs = Math.max(
    monthToTs(growthXMax),
    ...weightPoints.map((p) => p.ts),
    ...heightPoints.map((p) => p.ts),
    ...hcPoints.map((p) => p.ts),
  )

  /** 时间轴标签：M/D（跨年显示 YY/M/D，保持标签紧凑避免重叠） */
  const tsAxisLabel = (v: number) => {
    const d = new Date(v)
    const birth = new Date(birthTs)
    if (d.getFullYear() !== birth.getFullYear()) {
      return `${String(d.getFullYear()).slice(2)}/${d.getMonth() + 1}/${d.getDate()}`
    }
    return `${d.getMonth() + 1}/${d.getDate()}`
  }

  /** 最新一条记录的百分位信息（无出生日期或无记录时为 null） */
  function latestPercentile(field: WhoField, points: { ts: number; value: number }[]): number | null {
    if (!birthDate || points.length === 0) return null
    const last = points[points.length - 1]
    const month = ageInMonths(birthDate, last.ts)
    return estimatePercentile(whoPoints, month, field, last.value)
  }

  /** 图副标题：宝宝名 + 最新记录百分位（如「小糯米 · 最新 8.9kg ≈ P60」） */
  function growthSubtitle(field: WhoField, points: { ts: number; value: number }[]): string {
    const p = latestPercentile(field, points)
    if (p != null && points.length > 0) {
      const unit = field === 'weight' ? 'kg' : 'cm'
      const value = `${points[points.length - 1].value.toFixed(1)}${unit}`
      return `${babyName} · ${t('stats.growthLatestPercentile', { value, p })}`
    }
    return t('stats.growthSub', { name: babyName })
  }

  /** 生长结论：把最新一次测量的百分位翻译成区间文案（不做诊断） */
  function conclusionFor(
    field: WhoField,
    points: { ts: number; value: number }[],
    unit: string,
    labelKey: string,
  ): GrowthConclusionItem | null {
    const p = latestPercentile(field, points)
    if (p == null || points.length === 0) return null
    return {
      field,
      labelKey,
      value: points[points.length - 1].value,
      unit,
      percentile: p,
      band: percentileBand(p),
    }
  }

  const conclusions = useMemo(
    () =>
      [
        conclusionFor('weight', weightPoints, 'kg', 'stats.babyWeight'),
        conclusionFor('length', heightPoints, 'cm', 'stats.babyHeight'),
        conclusionFor('hc', hcPoints, 'cm', 'stats.babyHead'),
      ].filter((x): x is GrowthConclusionItem => x !== null),
    // conclusionFor 只依赖这些入参与 birthDate/whoPoints
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weightPoints, heightPoints, hcPoints, birthDate, whoPoints],
  )

  const weightOption = useMemo(
    () =>
      growthChartOption({
        theme: { axisColor, axisLineColor, splitLineColor },
        whoColors,
        points: weightPoints,
        field: 'weight',
        label: t('stats.babyWeight'),
        unit: 'kg',
        color: CHART_COLORS.feedAmount,
        xMin: growthXMin,
        xMax: growthXMaxTs,
        birthTs,
        maxMonth: growthXMax,
        birthDate,
        whoPoints,
        xLabel: tsAxisLabel,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [axisColor, axisLineColor, splitLineColor, whoColors, growthXMin, growthXMaxTs, growthXMax, weightPoints, t, whoPoints, birthTs, birthDate],
  )

  const heightOption = useMemo(
    () =>
      growthChartOption({
        theme: { axisColor, axisLineColor, splitLineColor },
        whoColors,
        points: heightPoints,
        field: 'length',
        label: t('stats.babyHeight'),
        unit: 'cm',
        color: CHART_COLORS.sleep,
        xMin: growthXMin,
        xMax: growthXMaxTs,
        birthTs,
        maxMonth: growthXMax,
        birthDate,
        whoPoints,
        xLabel: tsAxisLabel,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [axisColor, axisLineColor, splitLineColor, whoColors, growthXMin, growthXMaxTs, growthXMax, heightPoints, t, whoPoints, birthTs, birthDate],
  )

  const hcOption = useMemo(
    () =>
      growthChartOption({
        theme: { axisColor, axisLineColor, splitLineColor },
        whoColors,
        points: hcPoints,
        field: 'hc',
        label: t('stats.babyHead'),
        unit: 'cm',
        color: '#6AB0D8',
        xMin: growthXMin,
        xMax: growthXMaxTs,
        birthTs,
        maxMonth: growthXMax,
        birthDate,
        whoPoints,
        xLabel: tsAxisLabel,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [axisColor, axisLineColor, splitLineColor, whoColors, growthXMin, growthXMaxTs, growthXMax, hcPoints, t, whoPoints, birthTs, birthDate],
  )

  const weightSubtitle = growthSubtitle('weight', weightPoints)
  const heightSubtitle = growthSubtitle('length', heightPoints)
  const hcSubtitle = growthSubtitle('hc', hcPoints)

  return (
    <div className="growth-curve-charts">
      {hasBirthDate ? (
        <>
          <GrowthMetricChart
            title={t('stats.growthTitle')}
            subtitle={weightSubtitle}
            hasData={weightPoints.length > 0}
            option={weightOption}
            emptySubtitle={hasGrowthData ? t('stats.growthEmpty') : ''}
            emptyOption={emptyOption}
            onShowInfo={() => setGrowthInfoOpen(true)}
          />
          <GrowthMetricChart
            title={t('stats.heightTitle')}
            subtitle={heightSubtitle}
            hasData={heightPoints.length > 0}
            option={heightOption}
            emptySubtitle={hasGrowthData ? t('stats.heightEmpty') : ''}
            emptyOption={emptyOption}
            onShowInfo={() => setGrowthInfoOpen(true)}
          />
          <GrowthMetricChart
            title={t('stats.hcTitle')}
            subtitle={hcSubtitle}
            hasData={hcPoints.length > 0}
            option={hcOption}
            emptySubtitle={hasGrowthData ? t('stats.hcEmpty') : ''}
            emptyOption={emptyOption}
            onShowInfo={() => setGrowthInfoOpen(true)}
          />

          {!hasGrowthData && <div className={`card ${s['empty-inline']}`}>{t('stats.growthEmptyBoth')}</div>}

          <GrowthConclusionCard conclusions={conclusions} />
        </>
      ) : (
        <div className={`card ${s['empty-inline']}`}>{t('stats.growthCta', { name: babyName || t('common.baby') })}</div>
      )}

      <WhoInfoModal show={growthInfoOpen} onClose={() => setGrowthInfoOpen(false)} />
    </div>
  )
}
