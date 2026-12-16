import { describe, it, expect, afterEach } from 'vitest'
import {
  shouldSuggestBackup,
  parseBackup,
  BACKUP_REMIND_DAYS,
  getBackupSnoozeUntil,
  isBackupRemindEnabled,
  markBackedUp,
  setBackupRemindEnabled,
  snoozeBackupReminder,
  summarizeBackup,
  getStorageStatus,
} from './backup'
import type { ExportFile } from '@/types'

const DAY = 86_400_000

describe('shouldSuggestBackup', () => {
  const now = new Date('2026-10-23T10:00:00').getTime()

  it('没有数据时不提醒（新用户不被备份提示打扰）', () => {
    expect(shouldSuggestBackup({ lastBackupAt: null, hasData: false, now })).toBe(false)
  })

  it('有数据且从未备份时提醒', () => {
    expect(shouldSuggestBackup({ lastBackupAt: null, hasData: true, now })).toBe(true)
  })

  it('刚备份过不提醒', () => {
    expect(shouldSuggestBackup({ lastBackupAt: now - DAY, hasData: true, now })).toBe(false)
  })

  it('超过提醒天数后再次提醒', () => {
    expect(
      shouldSuggestBackup({ lastBackupAt: now - (BACKUP_REMIND_DAYS + 1) * DAY, hasData: true, now }),
    ).toBe(true)
  })

  it('恰好等于提醒天数时仍视为新鲜', () => {
    expect(
      shouldSuggestBackup({ lastBackupAt: now - BACKUP_REMIND_DAYS * DAY, hasData: true, now }),
    ).toBe(false)
  })

  it('关闭后静默期内不提醒（刷新页面也不重现）', () => {
    expect(
      shouldSuggestBackup({ lastBackupAt: null, hasData: true, now, snoozeUntil: now + DAY }),
    ).toBe(false)
  })

  it('静默期结束后重新提醒', () => {
    expect(
      shouldSuggestBackup({ lastBackupAt: null, hasData: true, now, snoozeUntil: now - 1 }),
    ).toBe(true)
  })

  it('设置页关闭备份提醒后永不提醒', () => {
    expect(shouldSuggestBackup({ lastBackupAt: null, hasData: true, now, enabled: false })).toBe(
      false,
    )
  })
})

describe('备份提醒静默与开关', () => {
  const now = new Date('2026-10-23T10:00:00').getTime()

  it('关闭提醒条后静默 1 天，成功备份后解除静默', () => {
    localStorage.clear()
    snoozeBackupReminder(now)
    expect(getBackupSnoozeUntil()).toBe(now + DAY)
    markBackedUp(now)
    expect(getBackupSnoozeUntil()).toBeNull()
  })

  it('开关默认开启；关闭可读回，重新开启会清掉静默期', () => {
    localStorage.clear()
    expect(isBackupRemindEnabled()).toBe(true)
    snoozeBackupReminder(now)
    setBackupRemindEnabled(false)
    expect(isBackupRemindEnabled()).toBe(false)
    setBackupRemindEnabled(true)
    expect(isBackupRemindEnabled()).toBe(true)
    expect(getBackupSnoozeUntil()).toBeNull()
  })
})

describe('parseBackup', () => {
  const valid = {
    meta: { app: 'babysitter', version: 4, exportedAt: '2026-10-23T00:00:00.000Z' },
    babies: [{ id: 1, name: '小糯米', avatarColor: 'c1', createdAt: 1 }],
    feedings: [{ id: 1, babyId: 1, type: 'breast', startTime: 1, createdAt: 1, updatedAt: 1 }],
    diapers: [],
    pumpings: [],
    sleeps: [],
  }

  it('解析合法备份并补齐可选表为空数组', () => {
    const parsed = parseBackup(JSON.stringify(valid))
    expect(parsed.babies).toHaveLength(1)
    expect(parsed.growths).toEqual([])
    expect(parsed.milestones).toEqual([])
  })

  it('拒绝非 JSON 文件', () => {
    expect(() => parseBackup('not json')).toThrow('invalidJson')
  })

  it('拒绝非本应用的 JSON', () => {
    expect(() => parseBackup(JSON.stringify({ meta: { app: 'other' } }))).toThrow('notBackup')
  })

  it('拒绝高于当前数据库版本的备份（避免降级写坏数据）', () => {
    const future = { ...valid, meta: { ...valid.meta, version: 999 } }
    expect(() => parseBackup(JSON.stringify(future))).toThrow('tooNew')
  })

  it('缺少 babies 数组时拒绝', () => {
    expect(() => parseBackup(JSON.stringify({ meta: { app: 'babysitter', version: 4 } }))).toThrow(
      'notBackup',
    )
  })
})


describe('summarizeBackup', () => {
  const meta = { app: 'babysitter' as const, version: 4, exportedAt: '2026-12-15T12:34:56.000Z' }
  const baby = { id: 1, name: '小糯米', avatarColor: '#fff', createdAt: 1 }

  it('汇总宝宝与各记录表数量，缺失可选表按 0 处理', () => {
    const data: ExportFile = {
      meta,
      babies: [baby],
      feedings: [
        { id: 1, babyId: 1, type: 'breast', startTime: 1, createdAt: 1, updatedAt: 1 },
        { id: 2, babyId: 1, type: 'bottle_formula', startTime: 2, amount: 120, createdAt: 1, updatedAt: 1 },
      ],
      diapers: [{ id: 1, babyId: 1, type: 'wet', time: 1, createdAt: 1, updatedAt: 1 }],
      pumpings: [],
      sleeps: [
        { id: 1, babyId: 1, type: 'nap', startTime: 1, endTime: 2, createdAt: 1, updatedAt: 1 },
      ],
    }
    const summary = summarizeBackup(data)
    expect(summary.babies).toBe(1)
    expect(summary.records).toBe(4)
    expect(summary.counts.feedings).toBe(2)
    expect(summary.counts.diapers).toBe(1)
    expect(summary.counts.sleeps).toBe(1)
    expect(summary.counts.milestones).toBe(0)
    expect(summary.exportedAt).toBe(meta.exportedAt)
    expect(summary.version).toBe(4)
  })

  it('空备份返回 0 条记录，counts 覆盖全部记录表', () => {
    const summary = summarizeBackup({
      meta,
      babies: [],
      feedings: [],
      diapers: [],
      pumpings: [],
      sleeps: [],
    })
    expect(summary.babies).toBe(0)
    expect(summary.records).toBe(0)
    expect(Object.keys(summary.counts)).toEqual([
      'feedings',
      'diapers',
      'pumpings',
      'sleeps',
      'growths',
      'solidFoods',
      'medications',
      'vaccinations',
      'temperatures',
      'milestones',
    ])
    expect(Object.values(summary.counts).every((n) => n === 0)).toBe(true)
  })
})

describe('getStorageStatus', () => {
  const originalStorage = Object.getOwnPropertyDescriptor(navigator, 'storage')

  function stubStorage(value: unknown) {
    Object.defineProperty(navigator, 'storage', { configurable: true, value })
  }

  afterEach(() => {
    if (originalStorage) Object.defineProperty(navigator, 'storage', originalStorage)
    else Reflect.deleteProperty(navigator, 'storage')
  })

  it('StorageManager 缺失时返回 unsupported', async () => {
    stubStorage(undefined)
    expect(await getStorageStatus()).toEqual({
      supported: false,
      persisted: false,
      usage: null,
      quota: null,
    })
  })

  it('正常透传 persisted 与 estimate 结果', async () => {
    stubStorage({
      persisted: async () => true,
      estimate: async () => ({ usage: 12_345_678, quota: 2_147_483_648 }),
    })
    expect(await getStorageStatus()).toEqual({
      supported: true,
      persisted: true,
      usage: 12_345_678,
      quota: 2_147_483_648,
    })
  })

  it('persisted 抛错时降级为 false，不影响用量读取', async () => {
    stubStorage({
      persisted: async () => {
        throw new Error('denied')
      },
      estimate: async () => ({ usage: 1, quota: 2 }),
    })
    expect(await getStorageStatus()).toEqual({
      supported: true,
      persisted: false,
      usage: 1,
      quota: 2,
    })
  })

  it('estimate 抛错时 supported=true 但用量为空', async () => {
    stubStorage({
      persisted: async () => false,
      estimate: async () => {
        throw new Error('unavailable')
      },
    })
    expect(await getStorageStatus()).toEqual({
      supported: true,
      persisted: false,
      usage: null,
      quota: null,
    })
  })

  it('只有 persisted 能力时仍返回持久化状态', async () => {
    stubStorage({ persisted: async () => true })
    expect(await getStorageStatus()).toEqual({
      supported: false,
      persisted: true,
      usage: null,
      quota: null,
    })
  })
})
