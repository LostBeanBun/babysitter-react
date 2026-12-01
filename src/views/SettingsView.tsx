'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '@/components/common/PageHeader'
import ReminderParam from '@/components/settings/ReminderParam'
import BabyEditModal from '@/components/settings/BabyEditModal'
import ConfirmModal from '@/components/settings/ConfirmModal'
import DataManageCard from '@/components/settings/DataManageCard'
import ShareCard from '@/components/settings/ShareCard'
import AboutCard from '@/components/settings/AboutCard'
import { clearBabyData, db } from '@/db'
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
import s from './SettingsView.module.css'

export default function SettingsView() {
  const { t } = useTranslation()
  const { babies, activeBaby, activeBabyId, setActiveBabyId } = useBabies()

  useEffect(() => {
    document.title = `${t('nav.settings')} · ${t('app.name')}`
  }, [t])

  const [babyModal, setBabyModal] = useState<{ mode: 'add' | 'edit'; baby?: Baby } | null>(null)
  const [deleteBabyConfirm, setDeleteBabyConfirm] = useState<Baby | null>(null)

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

  /** 通知状态文案与色调（iOS 未安装 / 权限被拒时给出可操作提示） */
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
  const recommendedHours = useMemo(() => recommendedIntervalMs(activeBaby) / MS_PER_HOUR, [activeBaby])

  function applyAgeRecommendation() {
    if (!reminders) return
    const hours = recommendedHours
    const next: ReminderConfig = {
      ...reminders,
      feed: { ...reminders.feed, intervalHours: clampIntervalHours(hours, 0) },
    }
    setReminders(next)
    saveReminders(next, activeBabyId)
    toast(t('settings.recommendApplied', { hours }))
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

  function openAddBaby() {
    setBabyModal({ mode: 'add' })
  }

  function openEditBaby(b: Baby) {
    setBabyModal({ mode: 'edit', baby: b })
  }

  async function confirmDeleteBaby() {
    const id = deleteBabyConfirm?.id
    if (id == null) return
    await clearBabyData(id)
    await db.babies.delete(id)
    if (activeBabyId === id) setActiveBabyId(null)
    setDeleteBabyConfirm(null)
  }

  function babyAge(b: Baby): string {
    if (!b.birthDate) return t('settings.noBirthDate')
    // eslint-disable-next-line react-hooks/purity -- 年龄计算依赖当前时刻，渲染时读取即可
    const diff = Date.now() - new Date(b.birthDate + 'T00:00:00').getTime()
    if (diff < 0) return t('settings.birthdayUpcoming')
    const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30.44))
    if (months < 1) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      return t('settings.ageDays', { n: days })
    }
    if (months < 12) return t('settings.ageMonths', { n: months })
    const years = Math.floor(months / 12)
    return t('settings.ageYears', { years, months: months % 12 })
  }

  return (
    <div className={`page ${s['settings-page']}`}>
      <PageHeader />

      {/* 宝宝管理 */}
      <p className="section-title">{t('settings.babyManage')}</p>
      <div className="card">
        <div className={s['baby-list']}>
          {babies.map((b) => (
            <div
              key={b.id}
              className={`${s['baby-item']} ${b.id === activeBabyId ? s.active : ''}`}
              onClick={() => b.id != null && setActiveBabyId(b.id)}
            >
              <div className={s['baby-avatar']} style={{ background: b.avatarColor }}>
                {b.avatar ?? b.name[0]}
              </div>
              <div className={s['baby-info']}>
                <p className={s['baby-name']}>
                  {b.name}
                  {b.id === activeBabyId ? t('common.current') : ''}
                </p>
                <p className={s['baby-meta']}>
                  {b.gender
                    ? t(b.gender === 'boy' ? 'settings.genderBoy' : 'settings.genderGirl')
                    : t('settings.genderUnknown')}
                  · {babyAge(b)}
                </p>
              </div>
              <div className={s['baby-actions']}>
                <button
                  className={s['icon-btn']}
                  title={t('common.edit')}
                  onClick={(e) => {
                    e.stopPropagation()
                    openEditBaby(b)
                  }}
                >
                  ✏️
                </button>
                <button
                  className={s['icon-btn']}
                  title={t('common.delete')}
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeleteBabyConfirm(b)
                  }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
        <button className="btn btn-outline btn-block" onClick={openAddBaby}>
          + {t('settings.addBaby')}
        </button>
      </div>

      {/* 提醒设置 */}
      <p className="section-title">{t('settings.reminderSectionTitle')}</p>
      <div className="card">
        <p className={s['data-tip']}>{t('settings.reminderTip')}</p>
        <p className={`${s['data-tip']} ${s['reminder-scope']}`}>
          {activeBaby ? t('settings.reminderScope', { name: activeBaby.name }) : t('settings.reminderScopeNoBaby')}
        </p>
        <div className={`${s['notify-status']} ${s[`notify-status--${notifyStatusTone(notifyStatus)}`] ?? ''}`}>
          <span className={s['notify-dot']} aria-hidden="true" />
          <span>{notifyStatusLabel(notifyStatus)}</span>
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

      {/* 分享给朋友 */}
      <p className="section-title">{t('settings.shareSection')}</p>
      <ShareCard />

      {/* 数据管理 */}
      <p className="section-title">{t('settings.dataManage')}</p>
      <DataManageCard activeBaby={activeBaby ?? null} />

      {/* 关于 */}
      <p className="section-title">{t('settings.about')}</p>
      <AboutCard />

      {/* 宝宝编辑弹窗 */}
      <BabyEditModal
        show={babyModal !== null}
        mode={babyModal?.mode ?? 'add'}
        baby={babyModal?.baby ?? null}
        onClose={() => setBabyModal(null)}
      />

      {/* 删除宝宝确认 */}
      <ConfirmModal
        show={deleteBabyConfirm !== null}
        title={t('settings.deleteBabyTitle')}
        text={t('settings.deleteBabyText', { name: deleteBabyConfirm?.name ?? '' })}
        confirmLabel={t('log.confirmDelete')}
        onClose={() => setDeleteBabyConfirm(null)}
        onConfirm={confirmDeleteBaby}
      />

    </div>
  )
}
