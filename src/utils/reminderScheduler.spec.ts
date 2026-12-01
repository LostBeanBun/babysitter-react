import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  loadReminders,
  saveReminders,
  checkReminders,
  clampIntervalHours,
  INTERVAL_MAX_HOURS,
  DEFAULT_REMINDERS,
  isQuietNow,
  snoozeReminder,
  isSnoozed,
  nextReminderCheckAt,
  onRemindersChanged,
  type ReminderContext,
} from '@/utils/reminderScheduler'
import type { Feeding, Medication, Vaccination, DiaperChange, Baby } from '@/types'

vi.mock('@/i18n', () => ({ default: { t: (key: string) => key, language: 'zh-CN' } }))

function makeContext(partial: Partial<ReminderContext> = {}): ReminderContext {
  return {
    now: new Date(2026, 0, 1, 12, 0).getTime(),
    baby: undefined,
    feedings: [],
    medications: [],
    vaccinations: [],
    diapers: [],
    sleeps: [],
    ...partial,
  }
}

function feeding(startTime: number): Feeding {
  return { babyId: 1, type: 'bottle_formula', startTime, amount: 100, createdAt: 0, updatedAt: 0 }
}

function medication(time: number, name = '退烧药'): Medication {
  return { babyId: 1, time, name, dose: '5ml', createdAt: 0, updatedAt: 0 }
}

function vaccination(date: number, name = '乙肝疫苗'): Vaccination {
  return { babyId: 1, date, name, dose: '第 1 剂', status: 'planned', createdAt: 0, updatedAt: 0 }
}

function diaper(time: number): DiaperChange {
  return { babyId: 1, type: 'wet', time, createdAt: 0, updatedAt: 0 }
}

function baby(birthDate = '2025-01-01'): Baby {
  return { id: 1, name: '小糯米', gender: 'girl', birthDate, avatarColor: '#FFF', createdAt: 0 }
}

beforeEach(() => {
  localStorage.clear()
})

describe('loadReminders / saveReminders', () => {
  it('默认全部关闭', () => {
    const cfg = loadReminders()
    expect(cfg.feed.enabled).toBe(false)
    expect(cfg.sleep.enabled).toBe(false)
    expect(cfg.medication.enabled).toBe(false)
    expect(cfg.vaccination.enabled).toBe(false)
    expect(cfg.diaper.enabled).toBe(false)
  })

  it('saveReminders 后原样读回', () => {
    const cfg = { ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 3 } }
    saveReminders(cfg)
    const loaded = loadReminders()
    expect(loaded.feed.enabled).toBe(true)
    expect(loaded.feed.intervalHours).toBe(3)
  })

  it('兼容旧版喂奶提醒开关', () => {
    localStorage.setItem('babysitter.feedReminder', 'on')
    expect(loadReminders().feed.enabled).toBe(true)
  })

  it('损坏的配置回退默认', () => {
    localStorage.setItem('babysitter.reminders', 'not-json{')
    const cfg = loadReminders()
    expect(cfg.feed.enabled).toBe(false)
  })

  it('载入清洗：越界间隔钳回 [min, 24]', () => {
    localStorage.setItem(
      'babysitter.reminders',
      JSON.stringify({
        feed: { enabled: true, intervalHours: -5 },
        medication: { enabled: true, intervalHours: 999 },
        diaper: { enabled: true, intervalHours: 0 },
        sleep: { enabled: true, time: '20:00', intervalHours: 100 },
      }),
    )
    const cfg = loadReminders()
    expect(cfg.feed.intervalHours).toBe(0)
    expect(cfg.medication.intervalHours).toBe(INTERVAL_MAX_HOURS)
    expect(cfg.diaper.intervalHours).toBe(1)
    expect(cfg.sleep.intervalHours).toBe(INTERVAL_MAX_HOURS)
  })
})

describe('按宝宝隔离', () => {
  it('不同宝宝各自保存配置，互不影响', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 4 } }, 1)
    saveReminders({ ...DEFAULT_REMINDERS, diaper: { enabled: true, intervalHours: 2 } }, 2)

    expect(loadReminders(1).feed.enabled).toBe(true)
    expect(loadReminders(1).diaper.enabled).toBe(false)
    expect(loadReminders(2).diaper.enabled).toBe(true)
    expect(loadReminders(2).feed.enabled).toBe(false)
  })

  it('未配置过的宝宝使用默认值', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 4 } }, 1)
    expect(loadReminders(3).feed.enabled).toBe(false)
  })

  it('旧版全局配置迁移给首个读取的宝宝，其余宝宝用默认值', () => {
    localStorage.setItem(
      'babysitter.reminders',
      JSON.stringify({ feed: { enabled: true, intervalHours: 5 } }),
    )

    expect(loadReminders(1).feed.enabled).toBe(true)
    expect(loadReminders(1).feed.intervalHours).toBe(5)
    // 迁移只发生一次：另一个宝宝不会继承同一份配置
    expect(loadReminders(2).feed.enabled).toBe(false)
  })

  it('稍后提醒按宝宝隔离', () => {
    const now = new Date(2026, 0, 1, 12, 0).getTime()
    snoozeReminder('feed', 15, now, 1)

    expect(isSnoozed('feed', now + 60_000, 1)).toBe(true)
    expect(isSnoozed('feed', now + 60_000, 2)).toBe(false)
  })

  it('checkReminders 读取当前宝宝的配置', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 3 } }, 1)
    const now = new Date(2026, 0, 1, 12, 0).getTime()
    const feedings = [feeding(now - 5 * 3600_000)]

    expect(checkReminders(makeContext({ now, baby: baby(), feedings })).some((h) => h.type === 'feed')).toBe(
      true,
    )
    expect(
      checkReminders(makeContext({ now, baby: { ...baby(), id: 2 }, feedings })).length,
    ).toBe(0)
  })
})

describe('通知落地页', () => {
  it('各类提醒携带对应记录页地址', () => {
    saveReminders({
      ...DEFAULT_REMINDERS,
      feed: { enabled: true, intervalHours: 3 },
      diaper: { enabled: true, intervalHours: 3 },
    })
    const now = new Date(2026, 0, 1, 12, 0).getTime()
    const hits = checkReminders(
      makeContext({
        now,
        feedings: [feeding(now - 5 * 3600_000)],
        diapers: [diaper(now - 5 * 3600_000)],
      }),
    )

    expect(hits.find((h) => h.type === 'feed')?.url).toBe('./log/?timer=feeding')
    expect(hits.find((h) => h.type === 'diaper')?.url).toBe('./log/?timer=diaper')
  })
})

describe('clampIntervalHours - 间隔输入边界', () => {
  it('空串与非法值回退 min', () => {
    expect(clampIntervalHours('', 1)).toBe(1)
    expect(clampIntervalHours('  ', 0)).toBe(0)
    expect(clampIntervalHours('abc', 1)).toBe(1)
  })

  it('负数钳到 min', () => {
    expect(clampIntervalHours('-3', 0)).toBe(0)
    expect(clampIntervalHours('-3', 1)).toBe(1)
  })

  it('超上限钳到 24', () => {
    expect(clampIntervalHours(999)).toBe(INTERVAL_MAX_HOURS)
    expect(clampIntervalHours('99999', 1)).toBe(INTERVAL_MAX_HOURS)
  })

  it('区间内原值保留（含边界值与小数）', () => {
    expect(clampIntervalHours('2.5', 0)).toBe(2.5)
    expect(clampIntervalHours(0, 0)).toBe(0)
    expect(clampIntervalHours(24, 1)).toBe(24)
    expect(clampIntervalHours(1, 1)).toBe(1)
  })
})

describe('checkReminders - 喂奶', () => {
  it('启用且超间隔且非节流期时触发', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 3 } })
    const ctx = makeContext({ feedings: [feeding(new Date(2026, 0, 1, 8, 0).getTime())] })
    const hits = checkReminders(ctx)
    expect(hits.some((h) => h.type === 'feed')).toBe(true)
    expect(hits.find((h) => h.type === 'feed')?.tag).toBe('reminder-feed')
  })

  it('未超间隔不触发', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 3 } })
    const ctx = makeContext({ feedings: [feeding(new Date(2026, 0, 1, 11, 0).getTime())] })
    expect(checkReminders(ctx).length).toBe(0)
  })

  it('节流期内不重复触发（5 分钟）', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 3 } })
    const ctx = makeContext({ feedings: [feeding(new Date(2026, 0, 1, 8, 0).getTime())] })
    expect(checkReminders(ctx).length).toBe(1)
    expect(checkReminders(ctx).length).toBe(0)
  })

  it('默认关闭时即使超间隔也不触发', () => {
    const ctx = makeContext({ feedings: [feeding(new Date(2026, 0, 1, 8, 0).getTime())] })
    expect(checkReminders(ctx).length).toBe(0)
  })
})

describe('checkReminders - 睡眠', () => {
  it('就寝时间窗口内触发（1 小时）', () => {
    saveReminders({ ...DEFAULT_REMINDERS, sleep: { enabled: true, time: '20:00', intervalHours: 0 } })
    const ctx = makeContext({ now: new Date(2026, 0, 1, 20, 30).getTime() })
    const hits = checkReminders(ctx)
    expect(hits.some((h) => h.type === 'sleep')).toBe(true)
  })

  it('窗口外不触发', () => {
    saveReminders({ ...DEFAULT_REMINDERS, sleep: { enabled: true, time: '20:00', intervalHours: 0 } })
    const ctx = makeContext({ now: new Date(2026, 0, 1, 21, 30).getTime() })
    expect(checkReminders(ctx).length).toBe(0)
  })
})

describe('checkReminders - 用药', () => {
  it('超间隔触发', () => {
    saveReminders({ ...DEFAULT_REMINDERS, medication: { enabled: true, intervalHours: 8 } })
    const ctx = makeContext({ medications: [medication(new Date(2026, 0, 1, 2, 0).getTime())] })
    const hits = checkReminders(ctx)
    expect(hits.some((h) => h.type === 'medication')).toBe(true)
  })
})

describe('checkReminders - 疫苗', () => {
  it('今天有待接种疫苗时触发', () => {
    saveReminders({ ...DEFAULT_REMINDERS, vaccination: { enabled: true } })
    const ctx = makeContext({
      vaccinations: [vaccination(new Date(2026, 0, 1, 9, 0).getTime())],
    })
    const hits = checkReminders(ctx)
    expect(hits.some((h) => h.type === 'vaccination')).toBe(true)
  })

  it('非今日待接种不触发', () => {
    saveReminders({ ...DEFAULT_REMINDERS, vaccination: { enabled: true } })
    const ctx = makeContext({ vaccinations: [vaccination(new Date(2026, 0, 2, 9, 0).getTime())] })
    expect(checkReminders(ctx).length).toBe(0)
  })
})

describe('checkReminders - 尿布', () => {
  it('超间隔触发', () => {
    saveReminders({ ...DEFAULT_REMINDERS, diaper: { enabled: true, intervalHours: 3 } })
    const ctx = makeContext({ diapers: [diaper(new Date(2026, 0, 1, 8, 0).getTime())] })
    const hits = checkReminders(ctx)
    expect(hits.some((h) => h.type === 'diaper')).toBe(true)
  })
})

describe('checkReminders - 综合', () => {
  it('多类提醒可同时触发', () => {
    saveReminders({
      ...DEFAULT_REMINDERS,
      feed: { enabled: true, intervalHours: 3 },
      diaper: { enabled: true, intervalHours: 3 },
    })
    const ctx = makeContext({
      feedings: [feeding(new Date(2026, 0, 1, 8, 0).getTime())],
      diapers: [diaper(new Date(2026, 0, 1, 8, 0).getTime())],
    })
    const hits = checkReminders(ctx)
    expect(hits.map((h) => h.type).sort()).toEqual(['diaper', 'feed'])
  })

  it('喂奶使用月龄建议间隔（intervalHours=0 时）', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 0 } })
    // 10 月龄宝宝建议间隔较大，8 小时前喂奶应触发
    const ctx = makeContext({
      baby: baby('2025-03-01'),
      feedings: [feeding(new Date(2026, 0, 1, 4, 0).getTime())],
    })
    expect(checkReminders(ctx).some((h) => h.type === 'feed')).toBe(true)
  })
})
describe('isQuietNow - 免打扰时段', () => {
  const quiet = (start: string, end: string, enabled = true) => ({
    ...DEFAULT_REMINDERS,
    quiet: { enabled, start, end },
  })

  const at = (h: number, m = 0) => new Date(2026, 0, 1, h, m).getTime()

  it('默认关闭时不静音', () => {
    expect(isQuietNow(DEFAULT_REMINDERS, at(23))).toBe(false)
  })

  it('普通区间（13:00–15:00）内静音、外不静音', () => {
    const cfg = quiet('13:00', '15:00')
    expect(isQuietNow(cfg, at(12, 59))).toBe(false)
    expect(isQuietNow(cfg, at(13, 0))).toBe(true)
    expect(isQuietNow(cfg, at(14, 59))).toBe(true)
    expect(isQuietNow(cfg, at(15, 0))).toBe(false)
  })

  it('跨零点区间（22:00–07:00）正确处理', () => {
    const cfg = quiet('22:00', '07:00')
    expect(isQuietNow(cfg, at(23))).toBe(true)
    expect(isQuietNow(cfg, at(3))).toBe(true)
    expect(isQuietNow(cfg, at(7))).toBe(false)
    expect(isQuietNow(cfg, at(12))).toBe(false)
  })

  it('起止相同视为未配置（避免整天静音）', () => {
    expect(isQuietNow(quiet('08:00', '08:00'), at(8))).toBe(false)
  })

  it('非法时间不静音', () => {
    expect(isQuietNow(quiet('25:00', '07:00'), at(23))).toBe(false)
  })
})

describe('snoozeReminder - 稍后提醒', () => {
  it('snooze 后窗口内不再触发，到期后恢复', () => {
    saveReminders({ ...DEFAULT_REMINDERS, feed: { enabled: true, intervalHours: 3 } })
    const base = new Date(2026, 0, 1, 12, 0).getTime()
    const ctx = makeContext({ now: base, feedings: [feeding(new Date(2026, 0, 1, 8, 0).getTime())] })
    expect(checkReminders(ctx).some((h) => h.type === 'feed')).toBe(true)

    snoozeReminder('feed', 15, base)
    expect(isSnoozed('feed', base + 14 * 60_000)).toBe(true)
    expect(checkReminders({ ...ctx, now: base + 14 * 60_000 }).length).toBe(0)
    expect(isSnoozed('feed', base + 16 * 60_000)).toBe(false)
    expect(checkReminders({ ...ctx, now: base + 16 * 60_000 }).some((h) => h.type === 'feed')).toBe(true)
  })

  it('免打扰时段内不发通知', () => {
    saveReminders({
      ...DEFAULT_REMINDERS,
      feed: { enabled: true, intervalHours: 3 },
      quiet: { enabled: true, start: '22:00', end: '07:00' },
    })
    const ctx = makeContext({
      now: new Date(2026, 0, 1, 23, 0).getTime(),
      feedings: [feeding(new Date(2026, 0, 1, 8, 0).getTime())],
    })
    expect(checkReminders(ctx).length).toBe(0)
  })
})

describe('nextReminderCheckAt - 精确调度', () => {
  const HOUR = 3_600_000

  it('默认无提醒时返回兜底时刻', () => {
    const ctx = makeContext()
    expect(nextReminderCheckAt(ctx)).toBe(ctx.now + 6 * HOUR)
  })

  it('喂奶按上次记录时间 + 间隔计算', () => {
    const now = new Date(2026, 0, 1, 12, 0).getTime()
    const cfg = structuredClone(DEFAULT_REMINDERS)
    cfg.feed.enabled = true
    cfg.feed.intervalHours = 2
    saveReminders(cfg)
    const ctx = makeContext({ now, feedings: [feeding(now - 1 * HOUR)] })
    expect(nextReminderCheckAt(ctx)).toBe(now - 1 * HOUR + 2 * HOUR + 1)
  })

  it('稍后提醒未到期时顺延到截止时间', () => {
    const now = new Date(2026, 0, 1, 12, 0).getTime()
    const cfg = structuredClone(DEFAULT_REMINDERS)
    cfg.feed.enabled = true
    cfg.feed.intervalHours = 1
    saveReminders(cfg)
    snoozeReminder('feed', 30, now)
    const ctx = makeContext({ now, feedings: [feeding(now - 5 * HOUR)] })
    expect(nextReminderCheckAt(ctx)).toBe(now + 30 * 60_000)
  })

  it('免打扰时段内顺延到结束时刻', () => {
    const now = new Date(2026, 0, 1, 14, 0).getTime()
    const cfg = structuredClone(DEFAULT_REMINDERS)
    cfg.quiet = { enabled: true, start: '13:00', end: '15:00' }
    saveReminders(cfg)
    const ctx = makeContext({ now })
    expect(nextReminderCheckAt(ctx)).toBe(new Date(2026, 0, 1, 15, 0).getTime())
  })

  it('睡眠固定时间已过窗口则排到明天', () => {
    const now = new Date(2026, 0, 1, 22, 0).getTime()
    const cfg = structuredClone(DEFAULT_REMINDERS)
    cfg.sleep.enabled = true
    cfg.sleep.time = '20:00'
    cfg.sleep.intervalHours = 0
    saveReminders(cfg)
    const ctx = makeContext({ now })
    expect(nextReminderCheckAt(ctx)).toBe(new Date(2026, 0, 2, 20, 0).getTime())
  })

  it('今天没有待接种疫苗时排到明天零点', () => {
    const now = new Date(2026, 0, 1, 12, 0).getTime()
    const cfg = structuredClone(DEFAULT_REMINDERS)
    cfg.vaccination.enabled = true
    saveReminders(cfg)
    const ctx = makeContext({ now })
    expect(nextReminderCheckAt(ctx)).toBe(new Date(2026, 0, 2, 0, 0).getTime() + 1)
  })

  it('配置变更会通知订阅者', () => {
    const listener = vi.fn()
    const off = onRemindersChanged(listener)
    const cfg = structuredClone(DEFAULT_REMINDERS)
    saveReminders(cfg)
    snoozeReminder('feed', 10)
    expect(listener).toHaveBeenCalledTimes(2)
    off()
    saveReminders(cfg)
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
