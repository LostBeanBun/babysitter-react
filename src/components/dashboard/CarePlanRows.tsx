'use client'

/**
 * 照护卡三行：喂养 / 睡眠 / 尿布。数值与提示文案由计划、今日统计与月龄参考推导，
 * 只负责展示与点击回填记录类型。
 */
import { useTranslation } from 'react-i18next'
import CareRow from '@/components/dashboard/CareRow'
import type { CarePlan } from '@/services/carePlan'
import type { TodayStats } from '@/services/todayStats'
import type { DailyGuide } from '@/utils/dailyGuides'
import { formatAmount, formatClock, formatDate, formatDuration, startOfDay } from '@/utils/format'
import { MS_PER_DAY } from '@/constants'
import type { RecordKind } from '@/types'
import s from './CarePlanRows.module.css'

export interface CarePlanRowsProps {
  plan: CarePlan
  stats: TodayStats
  /** 按月龄的每日参考（无出生日期时为 null） */
  guide: DailyGuide | null
  now: number
  onAdd: (kind: RecordKind) => void
}

export default function CarePlanRows({ plan, stats, guide, now, onAdd }: CarePlanRowsProps) {
  const { t } = useTranslation()

  function timeLabel(ts: number): string {
    const today = startOfDay(now)
    if (ts >= today) return formatClock(ts)
    if (ts >= today - MS_PER_DAY) return t('care.yesterday', { time: formatClock(ts) })
    return `${formatDate(ts).slice(5)} ${formatClock(ts)}`
  }

  /** 距上次喂养结束（或开始）已过去多久 */
  const feedValue = (() => {
    const f = plan.feeding
    if (f.activeSince != null) {
      return t('care.feedActive', {
        duration: formatDuration(Math.max(0, now - f.activeSince)),
      })
    }
    if (f.lastAt == null) return t('care.feedEmpty')
    return `${formatDuration(Math.max(0, now - f.lastAt))}${t('common.ago')}`
  })()

  /** 今日喂养汇总 + 上次喂养时间 */
  const feedHint = [
    t('care.todayMilk', {
      amount: formatAmount(stats.totalMilk),
      count: stats.feedCount,
    }),
    plan.feeding.lastAt != null
      ? t('care.lastAt', { time: timeLabel(plan.feeding.lastAt) })
      : '',
  ]
    .filter(Boolean)
    .join(' · ')

  /** 吸奶次数 / 母乳库存 + 月龄奶量参考 */
  const feedMeta = [
    t('care.feedMeta', {
      count: stats.pumpCount,
      stock: formatAmount(stats.breastStock),
    }),
    guide ? t('care.dailyGuide', { guide: guide.milk }) : '',
  ]
    .filter(Boolean)
    .join(' · ')

  const sleepValue = (() => {
    const sl = plan.sleep
    if (sl.activeSince != null) {
      return t('care.sleeping', {
        duration: formatDuration(Math.max(0, now - sl.activeSince)),
      })
    }
    if (sl.awakeMs == null) return t('care.sleepEmpty')
    return t('care.awake', { duration: formatDuration(sl.awakeMs) })
  })()

  /** 今日睡眠总时长 + 上次睡眠结束时间 */
  const sleepHint = [
    t('care.todaySleep', { duration: formatDuration(stats.sleepMs) }),
    plan.sleep.lastEndAt != null
      ? t('care.lastAt', { time: timeLabel(plan.sleep.lastEndAt) })
      : '',
  ]
    .filter(Boolean)
    .join(' · ')

  /** 清醒窗口参考 + 月龄睡眠参考 */
  const sleepMeta = [
    plan.sleep.activeSince != null
      ? t('care.sleepingHint')
      : plan.sleep.awakeMs != null
        ? t('care.awakeHint', {
            range: `${formatDuration(plan.sleep.wakeMinMs)}–${formatDuration(plan.sleep.wakeMaxMs)}`,
          })
        : '',
    guide ? t('care.dailyGuide', { guide: guide.sleep }) : '',
  ]
    .filter(Boolean)
    .join(' · ')

  /** 距上次换尿布已过去多久 */
  const diaperValue =
    plan.diaper.lastAt == null
      ? t('care.diaperEmpty')
      : `${formatDuration(Math.max(0, now - plan.diaper.lastAt))}${t('common.ago')}`

  /** 今日换尿布次数 + 上次时间 */
  const diaperHint = [
    t('care.todayDiaper', { count: stats.diaperCount }),
    plan.diaper.lastAt != null
      ? t('care.lastAt', { time: timeLabel(plan.diaper.lastAt) })
      : '',
  ]
    .filter(Boolean)
    .join(' · ')

  const diaperMeta = guide ? t('care.dailyGuide', { guide: guide.diaper }) : ''

  return (
    <div className={s['care-list']}>
      <CareRow
        icon="🍼"
        tone="feed"
        label={t('care.feeding')}
        value={feedValue}
        hint={feedHint}
        meta={feedMeta}
        live={plan.feeding.activeSince != null}
        attention={plan.feeding.overdue && plan.feeding.activeSince == null}
        onSelect={() => onAdd('feeding')}
      />
      <CareRow
        icon="😴"
        tone="sleep"
        label={t('care.sleep')}
        value={sleepValue}
        hint={sleepHint}
        meta={sleepMeta || undefined}
        live={plan.sleep.activeSince != null}
        attention={plan.sleep.overAwake && plan.sleep.activeSince == null}
        onSelect={() => onAdd('sleep')}
      />
      <CareRow
        icon="🧷"
        tone="diaper"
        label={t('care.diaper')}
        value={diaperValue}
        hint={diaperHint}
        meta={diaperMeta || undefined}
        attention={plan.diaper.overdue && plan.diaper.lastAt != null}
        onSelect={() => onAdd('diaper')}
      />
    </div>
  )
}
