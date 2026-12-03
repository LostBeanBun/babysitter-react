'use client'

/**
 * 单个成长指标卡：有记录时渲染曲线图，缺该指标但其它指标有数据时渲染空态卡片。
 * WHO 参考曲线说明按钮只触发 onShowInfo，弹窗由父级统一持有。
 */
import { useTranslation } from 'react-i18next'
import type { EChartsOption } from 'echarts'
import ChartCard from '@/components/charts/ChartCard'
import s from './GrowthMetricChart.module.css'

export interface GrowthMetricChartProps {
  title: string
  /** 有记录时的副标题：宝宝名 + 最新测量与百分位 */
  subtitle: string
  /** 该指标是否有记录 */
  hasData: boolean
  option: EChartsOption
  /** 该指标无记录但其它指标有数据时的副标题；为空表示三个指标都没有数据，由父级渲染整块空态 */
  emptySubtitle?: string
  /** 空态卡片使用的图表配置 */
  emptyOption: EChartsOption
  onShowInfo: () => void
}

export default function GrowthMetricChart({
  title,
  subtitle,
  hasData,
  option,
  emptySubtitle,
  emptyOption,
  onShowInfo,
}: GrowthMetricChartProps) {
  const { t } = useTranslation()

  if (!hasData) {
    return emptySubtitle ? <ChartCard title={title} subtitle={emptySubtitle} option={emptyOption} /> : null
  }

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      option={option}
      titleAction={
        <button
          type="button"
          className={s['growth-info-btn']}
          aria-label={t('stats.whoInfoTitle')}
          onClick={onShowInfo}
        >
          ?
        </button>
      }
    />
  )
}
