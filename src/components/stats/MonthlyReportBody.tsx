'use client'

/**
 * 月报正文：月度指标汇总、上月日均对比、照护小结、成长速度与打印入口。
 * 数据由 `MonthlyCard` 计算后传入，这里只负责展示与格式化。
 */
import { useTranslation } from 'react-i18next'
import CountUp from '@/components/common/CountUp'
import type { GrowthVelocityItem, MonthlyMetricRow } from '@/services/monthlyReport'
import { formatDuration, formatPercentChange, formatAmount } from '@/utils/format'
import s from './MonthlyReportBody.module.css'

export interface MonthlyReportBodyProps {
  /** 当月天数（已至少为 1），用于说明与日均换算口径 */
  monthDays: number
  /** 汇总指标（数值 + 格式化函数 + 副标题） */
  summaryItems: { label: string; num: number; format: (n: number) => string; sub: string }[]
  /** 与上月的日均对比行 */
  rows: MonthlyMetricRow[]
  /** 上个月份标签（如「2026 年 11 月」） */
  previousLabel: string
  /** 照护小结（图标 + 文案） */
  careRows: { key: string; icon: string; text: string }[]
  /** 最近两次测量的成长速度 */
  velocity: GrowthVelocityItem[]
}

export default function MonthlyReportBody({
  monthDays,
  summaryItems,
  rows,
  previousLabel,
  careRows,
  velocity,
}: MonthlyReportBodyProps) {
  const { t } = useTranslation()

  /** 日均值：次数保留一位小数，避免低频指标被取整成 0 */
  function formatDailyMetricValue(key: string, value: number): string {
    if (key === 'sleepMs') return formatDuration(value)
    if (
      key === 'totalMilkAmount' ||
      key === 'breastMilkAmount' ||
      key === 'formulaAmount' ||
      key === 'pumpAmount'
    ) {
      return formatAmount(value)
    }
    return t('common.times', { n: value.toFixed(1) })
  }

  function formatVelocity(v: GrowthVelocityItem): string {
    if (v.rate == null) return '—'
    return v.rateUnit === 'g/week'
      ? t('stats.monthly.rateWeight', { value: Math.round(v.rate) })
      : t('stats.monthly.rateLength', { value: v.rate.toFixed(1) })
  }

  function handlePrint() {
    window.print()
  }

  return (
    <>
      <span className={s['overview-sub']}>{t('stats.monthly.sub', { days: monthDays })}</span>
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

      <p className="section-title">{t('stats.monthly.compareTitle', { previous: previousLabel })}</p>
      <ul className={s['month-rows']}>
        {rows.map((row) => (
          <li key={row.key} className={s['month-row']}>
            <span className={s['month-row-label']}>{t(row.label)}</span>
            <span className={s['month-row-daily']}>{formatDailyMetricValue(row.key, row.currentDaily)}</span>
            <span
              className={`${s['month-row-change']} ${
                row.change === null ? s.none : row.change >= 0 ? s.up : s.down
              }`}
            >
              {row.change === null ? '—' : formatPercentChange(row.change)}
            </span>
            <span className={s['month-row-prev']}>
              {t('stats.monthly.previousDaily', {
                value: formatDailyMetricValue(row.key, row.previousDaily),
              })}
            </span>
          </li>
        ))}
      </ul>

      <p className="section-title">{t('stats.monthly.careTitle')}</p>
      {careRows.length > 0 ? (
        <ul className={s['care-list']}>
          {careRows.map((row) => (
            <li key={row.key} className={s['care-item']}>
              <span className={s['care-icon']} aria-hidden="true">
                {row.icon}
              </span>
              <span>{row.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s['note-text']}>{t('stats.monthly.noInsight')}</p>
      )}

      {velocity.length > 0 && (
        <>
          <p className="section-title">{t('stats.monthly.growthTitle')}</p>
          <ul className={s['velocity-list']}>
            {velocity.map((v) => (
              <li key={v.field} className={s['velocity-item']}>
                <span className={s['velocity-label']}>{t(v.labelKey)}</span>
                <span className={s['velocity-value']}>{formatVelocity(v)}</span>
                <span className={s['velocity-sub']}>
                  {t('stats.monthly.percentile', {
                    value: v.percentile == null ? '—' : Math.round(v.percentile),
                  })}
                  {v.percentileDelta != null
                    ? ` ${v.percentileDelta >= 0 ? '+' : ''}${Math.round(v.percentileDelta)}`
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <button className={`btn btn-outline btn-block ${s['report-btn']}`} type="button" onClick={handlePrint}>
        {t('stats.monthly.print')}
      </button>
      <p className={`${s['note-text']} ${s['print-hint']}`}>{t('stats.monthly.printHint')}</p>
    </>
  )
}
