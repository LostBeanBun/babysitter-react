'use client'

/**
 * 生长结论卡：把最新一次测量的百分位翻译成可读区间文案（不做诊断）。
 * 结论数据由父级按 WHO 参考值计算后传入。
 */
import { useTranslation } from 'react-i18next'
import type { WhoField } from '@/constants/whoGrowth'
import type { PercentileBand } from '@/utils/growthPercentile'
import s from './GrowthConclusionCard.module.css'

export interface GrowthConclusionItem {
  field: WhoField
  labelKey: string
  value: number
  unit: string
  percentile: number
  band: PercentileBand
}

export interface GrowthConclusionCardProps {
  conclusions: GrowthConclusionItem[]
}

export default function GrowthConclusionCard({ conclusions }: GrowthConclusionCardProps) {
  const { t } = useTranslation()

  if (conclusions.length === 0) return null

  return (
    <div className={`card ${s['growth-conclusion']}`}>
      <p className={s['gc-title']}>{t('stats.growthConclusionTitle')}</p>
      <ul className={s['gc-list']}>
        {conclusions.map((c) => (
          <li key={c.field} className={s['gc-row']}>
            <span className={s['gc-label']}>{t(c.labelKey)}</span>
            <span className={s['gc-value']}>
              {c.value.toFixed(1)}
              {c.unit}
            </span>
            <span className={s['gc-percentile']}>P{c.percentile}</span>
            <span className={`${s['gc-band']} ${s[c.band]}`}>{t(`stats.bands.${c.band}`)}</span>
          </li>
        ))}
      </ul>
      <p className={s['gc-note']}>{t('stats.growthConclusionNote')}</p>
    </div>
  )
}
