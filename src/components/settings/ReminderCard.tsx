'use client'

/**
 * 设置页「提醒设置」卡片：各类提醒开关、参数、免打扰时段与月龄推荐。
 * 配置按宝宝独立存储，切换宝宝时重新载入。
 */
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ReminderParam from '@/components/settings/ReminderParam'
import { MS_PER_HOUR } from '@/constants'
import {
  clampIntervalHours,
  loadReminders,
  saveReminders,
  type ReminderConfig,
  type ReminderType,
} from '@/utils/reminderScheduler'
import { recommendedIntervalMs } from '@/utils/feedingGuide'
import { useBabies } from '@/stores/baby'
import { toast } from '@/stores/toast'
import { getNotifyStatus, requestNotifyPermission, type NotifyStatus } from '@/services/notification'
import type { Baby } from '@/types'
import s from './ReminderCard.module.css'

export default function ReminderCard({ activeBaby }: { activeBaby: Baby | null }) {
  const { t } = useTranslation()
  const { activeBabyId } = useBabies()

  // —— 提醒配置（按宝宝隔离；loadReminders 访问 localStorage，须在客户端 effect 中加载）——
  const [reminders, setReminders] = useState<ReminderConfig | null>(null)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 客户端 localStorage 初始化
    setReminders(loadReminders(activeBabyId))
  }, [activeBabyId])

  // —— 通知权限状态（iOS 未添加到主屏幕时无法授权）——
  const [notifyStatus, setNotifyStatus] = useState<NotifyStatus>('unsupported')
  useEffect(() => {
    const refresh = () => setNotifyStatus(getNotifyStatus())
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  /** 通知状态文案（iOS 未安装 / 权限被拒时给出可操作提示） */
  function notifyStatusLabel(status: NotifyStatus): string {
    switch (status) {
      case 'granted':
        return t('settings.notifyGranted')
      case 'default':
        return t('settings.notifyDefault')
      case 'denied':
        return t('settings.notifyDenied')
      case 'ios-install':
        return t('settings.notifyIosInstall')
      default:
        return t('settings.notifyUnsupported')
    }
  }

  function notifyStatusTone(status: NotifyStatus): string {
    switch (status) {
      case 'granted':
        return 'ok'
      case 'denied':
        return 'danger'
      case 'default':
      case 'ios-install':
        return 'warn'
      default:
        return 'muted'
    }
  }

  async function toggleReminder(type: ReminderType) {
    if (!reminders) return
    const next: ReminderConfig = {
      ...reminders,
      [type]: { ...reminders[type], enabled: !reminders[type].enabled },
    }
    setReminders(next)
    if (next[type].enabled) {
      const status = await requestNotifyPermission()
      setNotifyStatus(status)
      if (status === 'denied') toast(t('settings.notifyDeniedToast'))
      else if (status === 'unsupported') toast(t('settings.notifyUnsupportedToast'))
      else if (status === 'ios-install') toast(t('settings.notifyIosToast'))
    }
    saveReminders(next, activeBabyId)
  }

  /** 间隔提交：组件已钳制边界，此处合并写状态与持久化（React 状态异步，分两步会存旧值） */
  function commitInterval(type: 'feed' | 'medication' | 'diaper' | 'sleep', v: number | string) {
    if (!reminders) return
    const hours = typeof v === 'number' ? v : Number(v)
    const next = { ...reminders, [type]: { ...reminders[type], intervalHours: hours } }
    setReminders(next)
    saveReminders(next, activeBabyId)
  }

  /** 时间提交：同样合并写状态与持久化 */
  function commitSleepTime(v: number | string) {
    if (!reminders) return
    const next = { ...reminders, sleep: { ...reminders.sleep, time: String(v) } }
    setReminders(next)
    saveReminders(next, activeBabyId)
  }

  /** 免打扰开关：开启后时间段内不发系统通知 */
  function toggleQuiet() {
    if (!reminders) return
    const next: ReminderConfig = {
      ...reminders,
      quiet: { ...reminders.quiet, enabled: !reminders.quiet.enabled },
    }
    setReminders(next)
    saveReminders(next, activeBabyId)
  }

  /** 免打扰起止时间提交 */
  function commitQuietTime(which: 'start' | 'end', v: number | string) {
    if (!reminders) return
    const next: ReminderConfig = {
      ...reminders,
      quiet: { ...reminders.quiet, [which]: String(v) },
    }
    setReminders(next)
    saveReminders(next, activeBabyId)
  }

  /** 按月龄推荐喂奶间隔（点击后写入喂奶提醒配置） */
  const recommendedHours = useMemo(
    () => recommendedIntervalMs(activeBaby ?? undefined) / MS_PER_HOUR,
    [activeBaby],
  )

  function applyAgeRecommendation() {
    if (!reminders) return
    const hours = recommendedHours
    const next: ReminderConfig = {
      ...reminders,
      feed: { ...reminders.feed, intervalHours: clampIntervalHours(hours, 0) },
    }
    setReminders(next)
    saveReminders(next, activeBabyId)
    toast(t('settings.recommendApplied', { hours }), 'success')
  }

  const reminderRows = useMemo(
    () => [
      { type: 'feed' as const, title: t('reminders.feed.title'), sub: t('reminders.feed.sub') },
      { type: 'sleep' as const, title: t('reminders.sleep.title'), sub: t('reminders.sleep.sub') },
      { type: 'medication' as const, title: t('reminders.medication.title'), sub: t('reminders.medication.sub') },
      { type: 'vaccination' as const, title: t('reminders.vaccination.title'), sub: t('reminders.vaccination.sub') },
      { type: 'diaper' as const, title: t('reminders.diaper.title'), sub: t('reminders.diaper.sub') },
    ],
    [t],
  )

  return (
    <div className="card">
      <p className={s['data-tip']}>{t('settings.reminderTip')}</p>
      <p className={`${s['data-tip']} ${s['reminder-scope']}`}>
        {activeBaby ? t('settings.reminderScope', { name: activeBaby.name }) : t('settings.reminderScopeNoBaby')}
      </p>
      <div className={`${s['notify-status']} ${s[`notify-status--${notifyStatusTone(notifyStatus)}`] ?? ''}`}>
        <span className={s['notify-dot']} aria-hidden="true" />
        <span className={s['notify-text']}>{notifyStatusLabel(notifyStatus)}</span>
      </div>
      {reminders &&
        reminderRows.map((r) => (
          <div key={r.type} className={s['reminder-block']}>
            <div className={s['reminder-row']}>
              <div className={s['reminder-info']}>
                <p className={s['reminder-title']}>{r.title}</p>
                <p className={s['reminder-sub']}>{r.sub}</p>
              </div>
              <button
                className={`${s.switch} ${reminders[r.type].enabled ? s.on : ''}`}
                role="switch"
                aria-checked={reminders[r.type].enabled}
                onClick={() => toggleReminder(r.type)}
              >
                <span className={s['switch-knob']} />
              </button>
            </div>
            {reminders[r.type].enabled && r.type !== 'vaccination' && (
              <div className={s['reminder-param']}>
                {r.type === 'feed' && (
                  <ReminderParam
                    mode="interval"
                    label={t('reminders.intervalLabel')}
                    value={reminders.feed.intervalHours}
                    min={0}
                    step={0.5}
                    placeholder={t('reminders.intervalPh', { n: '2.5' })}
                    hint={t('reminders.feed.hint')}
                    onCommit={(v) => commitInterval('feed', v)}
                  />
                )}
                {r.type === 'sleep' && (
                  <ReminderParam
                    mode="time"
                    label={t('reminders.sleepTimeLabel')}
                    value={reminders.sleep.time}
                    placeholder={t('common.selectTime')}
                    onCommit={commitSleepTime}
                  />
                )}
                {r.type === 'sleep' && reminders.sleep.enabled && (
                  <ReminderParam
                    mode="interval"
                    label={t('reminders.intervalLabel')}
                    value={reminders.sleep.intervalHours}
                    min={0}
                    step={1}
                    placeholder={t('reminders.intervalPh', { n: '4' })}
                    hint={t('reminders.sleep.hint')}
                    onCommit={(v) => commitInterval('sleep', v)}
                  />
                )}
                {r.type === 'medication' && (
                  <ReminderParam
                    mode="interval"
                    label={t('reminders.intervalLabel')}
                    value={reminders.medication.intervalHours}
                    min={1}
                    step={1}
                    placeholder={t('reminders.intervalPh', { n: '6' })}
                    hint={t('reminders.medication.hint')}
                    onCommit={(v) => commitInterval('medication', v)}
                  />
                )}
                {r.type === 'diaper' && (
                  <ReminderParam
                    mode="interval"
                    label={t('reminders.intervalLabel')}
                    value={reminders.diaper.intervalHours}
                    min={1}
                    step={1}
                    placeholder={t('reminders.intervalPh', { n: '6' })}
                    hint={t('reminders.diaper.hint')}
                    onCommit={(v) => commitInterval('diaper', v)}
                  />
                )}
              </div>
            )}
          </div>
        ))}

      {/* 免打扰时段：区间内不发系统通知，页面内提醒条保留 */}
      {reminders && (
        <div className={s['reminder-block']}>
          <div className={s['reminder-row']}>
            <div className={s['reminder-info']}>
              <p className={s['reminder-title']}>{t('reminders.quietTitle')}</p>
              <p className={s['reminder-sub']}>{t('reminders.quietSub')}</p>
            </div>
            <button
              className={`${s.switch} ${reminders.quiet.enabled ? s.on : ''}`}
              role="switch"
              aria-checked={reminders.quiet.enabled}
              onClick={toggleQuiet}
            >
              <span className={s['switch-knob']} />
            </button>
          </div>
          {reminders.quiet.enabled && (
            <div className={s['reminder-param']}>
              <ReminderParam
                mode="time"
                label={t('reminders.quietStart')}
                value={reminders.quiet.start}
                placeholder={t('common.selectTime')}
                onCommit={(v) => commitQuietTime('start', v)}
              />
              <ReminderParam
                mode="time"
                label={t('reminders.quietEnd')}
                value={reminders.quiet.end}
                placeholder={t('common.selectTime')}
                onCommit={(v) => commitQuietTime('end', v)}
              />
            </div>
          )}
        </div>
      )}

      {/* 按月龄推荐喂奶间隔 */}
      {reminders && (
        <button className="btn btn-outline btn-block" onClick={applyAgeRecommendation}>
          {t('settings.recommendInterval', { hours: recommendedHours })}
        </button>
      )}
    </div>
  )
}
