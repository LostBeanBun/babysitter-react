'use client'

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBabies } from '@/stores/baby'
import { useRecordsLive } from '@/hooks/useRecordsLive'
import { useActiveTimer } from '@/hooks/useActiveTimer'
import { useDeleteUndo } from '@/hooks/useDeleteUndo'
import { buildCarePlan } from '@/services/carePlan'
import { buildHandoffSummary, formatHandoffText } from '@/services/handoff'
import { computeTodayStats } from '@/services/todayStats'
import { dailyGuide } from '@/utils/dailyGuides'
import { dayRange, startOfDay } from '@/utils/format'
import { MS_PER_HOUR } from '@/constants'
import { useDst } from '@/hooks/useDst'
import { loadReminders } from '@/utils/reminderScheduler'
import HandoffModal from '@/components/dashboard/HandoffModal'
import CarePlanRows from '@/components/dashboard/CarePlanRows'
import type { RecordKind } from '@/types'
import s from './CarePlanCard.module.css'

export interface CarePlanCardProps {
  now: number
  onAdd: (kind: RecordKind) => void
}

function keep<T extends { id?: number }>(
  items: T[],
  kind: string,
  isPending: (target: { kind: string; id: number }) => boolean,
): T[] {
  return items.filter((x) => !isPending({ kind, id: x.id! }))
}

/** 今日照护卡：今日汇总 + 下次喂养 / 清醒参考 + 交接摘要 */
export default function CarePlanCard({ now, onAdd }: CarePlanCardProps) {
  const { t } = useTranslation()
  const { activeBaby, activeBabyId } = useBabies()
  const { isPending } = useDeleteUndo()
  const activeTimer = useActiveTimer()

  const feedingsResult = useRecordsLive('feedings', activeBabyId)
  const diapersResult = useRecordsLive('diapers', activeBabyId)
  const pumpingsResult = useRecordsLive('pumpings', activeBabyId)
  const sleepsResult = useRecordsLive('sleeps', activeBabyId)
  const medicationsResult = useRecordsLive('medications', activeBabyId)
  const vaccinationsResult = useRecordsLive('vaccinations', activeBabyId)
  const temperaturesResult = useRecordsLive('temperatures', activeBabyId)

  const feedings = useMemo(
    () => keep(feedingsResult ?? [], 'feeding', isPending),
    [feedingsResult, isPending],
  )
  const diapers = useMemo(
    () => keep(diapersResult ?? [], 'diaper', isPending),
    [diapersResult, isPending],
  )
  const pumpings = useMemo(
    () => keep(pumpingsResult ?? [], 'pumping', isPending),
    [pumpingsResult, isPending],
  )
  const sleeps = useMemo(
    () => keep(sleepsResult ?? [], 'sleep', isPending),
    [sleepsResult, isPending],
  )
  const medications = useMemo(
    () => keep(medicationsResult ?? [], 'medication', isPending),
    [medicationsResult, isPending],
  )
  const vaccinations = useMemo(
    () => keep(vaccinationsResult ?? [], 'vaccination', isPending),
    [vaccinationsResult, isPending],
  )
  const temperatures = useMemo(
    () => keep(temperaturesResult ?? [], 'temperature', isPending),
    [temperaturesResult, isPending],
  )

  const dst = useDst()
  const todayStart = startOfDay(now)
  /** 当日结束（不含）：次日 0 点（冬夏令时适配开启时按本地自然日取次日零点） */
  const todayEnd = dayRange(todayStart, dst)[1]

  /** 今日汇总：奶量 / 喂养次数 / 吸奶 / 母乳库存 / 睡眠 / 尿布（按当日边界裁剪） */
  const stats = useMemo(
    () =>
      computeTodayStats({
        feedings: feedings.filter((f) => f.startTime >= todayStart && f.startTime < todayEnd),
        diapers: diapers.filter((d) => d.time >= todayStart && d.time < todayEnd),
        pumpings: pumpings.filter((p) => p.startTime >= todayStart && p.startTime < todayEnd),
        // 跨天 / 进行中的睡眠：只要与今日有重叠就纳入，具体时长由 computeTodayStats 裁剪
        sleeps: sleeps.filter(
          (sl) => (sl.endTime ?? now) >= todayStart && sl.startTime < todayEnd,
        ),
        todayStart,
        todayEnd,
        now,
      }),
    [feedings, diapers, pumpings, sleeps, todayStart, todayEnd, now],
  )

  /** 按月龄的每日参考（无出生日期时为 null） */
  const guide = useMemo(() => dailyGuide(activeBaby), [activeBaby])

  const activeFeedingStart = useMemo(() => {
    const active = activeTimer.records.find((r) => r.kind === 'feeding')
    if (!active) return undefined
    return feedings.find((f) => f.id === active.recordId)?.startTime ?? active.startTime
  }, [activeTimer.records, feedings])

  const activeSleepStart = useMemo(() => {
    const active = activeTimer.records.find((r) => r.kind === 'sleep')
    if (!active) return undefined
    return sleeps.find((sl) => sl.id === active.recordId)?.startTime ?? active.startTime
  }, [activeTimer.records, sleeps])

  /** 换尿布参考间隔（毫秒）：与提醒设置共用同一阈值（随渲染重新读取，设置变更即时生效） */
  const diaperIntervalMs = loadReminders(activeBabyId).diaper.intervalHours * MS_PER_HOUR

  const plan = useMemo(
    () =>
      buildCarePlan({
        baby: activeBaby,
        now,
        feedings,
        diapers,
        sleeps,
        medications,
        vaccinations,
        activeFeedingStart,
        activeSleepStart,
        diaperIntervalMs,
      }),
    [
      activeBaby,
      now,
      feedings,
      diapers,
      sleeps,
      medications,
      vaccinations,
      activeFeedingStart,
      activeSleepStart,
      diaperIntervalMs,
    ],
  )

  const [handoffOpen, setHandoffOpen] = useState(false)
  const handoffSummary = useMemo(
    () =>
      buildHandoffSummary({
        baby: activeBaby,
        now,
        feedings,
        diapers,
        pumpings,
        sleeps,
        medications,
        vaccinations,
        temperatures,
        activeFeedingStart,
        activeSleepStart,
      }),
    [
      activeBaby,
      now,
      feedings,
      diapers,
      pumpings,
      sleeps,
      medications,
      vaccinations,
      temperatures,
      activeFeedingStart,
      activeSleepStart,
    ],
  )
  const handoffText = useMemo(
    () =>
      formatHandoffText(
        handoffSummary,
        (key, params) => t(key, params ?? {}),
        activeBaby?.name ?? t('common.baby'),
      ),
    [handoffSummary, t, activeBaby],
  )

  /** 照护卡只展示喂养 / 睡眠 / 尿布，三者都为空时给出空态提示 */
  const hasCareRecords = feedings.length + sleeps.length + diapers.length > 0

  return (
    <section className={s['care-card']} aria-labelledby="care-title">
      <div className={s['care-head']}>
        <div className={s['care-heading']}>
          <h3 id="care-title" className={s['care-title']}>
            {t('care.title')}
          </h3>
          <p className={s['care-sub']}>{t('care.subtitle')}</p>
        </div>
        <button type="button" className={s['care-handoff']} onClick={() => setHandoffOpen(true)}>
          <span aria-hidden="true">📋</span>
          {t('care.handoff')}
        </button>
      </div>

      <CarePlanRows plan={plan} stats={stats} guide={guide} now={now} onAdd={onAdd} />

      {!hasCareRecords && <p className={s['care-empty']}>{t('care.empty')}</p>}

      <HandoffModal show={handoffOpen} text={handoffText} onClose={() => setHandoffOpen(false)} />
    </section>
  )
}
