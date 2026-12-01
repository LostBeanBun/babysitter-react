'use client'

import { useEffect } from 'react'
import { useBabies } from '@/stores/baby'
import { useRecordsLive } from '@/hooks/useRecordsLive'
import { checkReminders, nextReminderCheckAt, onRemindersChanged } from '@/utils/reminderScheduler'
import { canNotify, showReminderNotification, type ReminderNotification } from '@/services/notification'

/** 单次最长休眠：兜底防止时钟漂移 / 跨标签页改动导致错过检查 */
const MAX_SLEEP = 6 * 60 * 60_000
/** 通知权限不可用时的重试间隔（用户可能稍后在设置页授权） */
const NO_PERMISSION_RETRY = 5 * 60_000
/** 同一 tag 的通知冷却时间：避免重复弹出同一条提醒（与「稍后 15 分钟」对齐） */
const NOTIFY_COOLDOWN = 15 * 60_000

const lastSentAt = new Map<string, number>()

/** 同一 tag 在冷却期内只发一次；数据变化后再次命中会重新通知 */
function dueForNotify(hit: ReminderNotification, now: number): boolean {
  const last = lastSentAt.get(hit.tag)
  return last == null || now - last >= NOTIFY_COOLDOWN
}

/**
 * 全局提醒循环：挂载于 AppShell，任何路由/页面下到点检查提醒并发送系统通知。
 * 调度方式：按「最近一次提醒到期时间」设定 setTimeout，记录 / 配置变化时立即重算，
 * 替代固定 60 秒轮询；记录数据通过全局 live 订阅共享，不额外查询 Dexie。
 */
export function useReminderLoop() {
  const { activeBaby, activeBabyId } = useBabies()
  const feedings = useRecordsLive('feedings', activeBabyId)
  const medications = useRecordsLive('medications', activeBabyId)
  const vaccinations = useRecordsLive('vaccinations', activeBabyId)
  const diapers = useRecordsLive('diapers', activeBabyId)
  const sleeps = useRecordsLive('sleeps', activeBabyId)

  useEffect(() => {
    if (activeBabyId == null) return

    let timer: number | null = null
    let stopped = false

    function currentContext() {
      return {
        now: Date.now(),
        baby: activeBaby ?? null,
        feedings: feedings ?? [],
        medications: medications ?? [],
        vaccinations: vaccinations ?? [],
        diapers: diapers ?? [],
        sleeps: sleeps ?? [],
      }
    }

    function sendNotifications() {
      if (!canNotify()) return
      const now = Date.now()
      const hits = checkReminders({ ...currentContext(), now })
      // 移动端必须走 Service Worker 通知，点击行为由 SW 的 notificationclick 处理
      for (const h of hits) {
        if (!dueForNotify(h, now)) continue
        lastSentAt.set(h.tag, now)
        void showReminderNotification(h)
      }
    }

    function clearTimer() {
      if (timer != null) {
        window.clearTimeout(timer)
        timer = null
      }
    }

    /** 按下一次到期时间安排唤醒；到期时间已过则立即执行 */
    function schedule() {
      clearTimer()
      const now = Date.now()
      const next = canNotify() ? nextReminderCheckAt(currentContext()) : now + NO_PERMISSION_RETRY
      timer = window.setTimeout(run, Math.max(0, Math.min(next - now, MAX_SLEEP)))
    }

    function run() {
      if (stopped) return
      timer = null
      sendNotifications()
      schedule()
    }

    // 记录 / 宝宝数据变化会重跑本 effect（live 订阅更新），立即重算
    run()

    const offRemindersChanged = onRemindersChanged(run)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') run()
    }
    const onStorageChange = (e: StorageEvent) => {
      if (e.key?.startsWith('babysitter.reminder')) run()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('storage', onStorageChange)

    return () => {
      stopped = true
      offRemindersChanged()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('storage', onStorageChange)
      clearTimer()
    }
  }, [activeBaby, activeBabyId, feedings, medications, vaccinations, diapers, sleeps])
}
