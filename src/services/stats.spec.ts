import { describe, it, expect } from 'vitest'
import {
  buildDailySeries,
  aggregateRange,
  compareRanges,
  earliestRecordStart,
  RANGE_PRESETS,
} from '@/services/stats'
import type { RecordDatasets } from '@/services/stats'
import type { Feeding, Sleep, DiaperChange, Pumping } from '@/types'
import { startOfDay } from '@/utils/format'

const DAY = 24 * 3600 * 1000

function feed(partial: Partial<Feeding>): Feeding {
  return {
    babyId: 1,
    type: 'bottle_formula',
    startTime: 0,
    amount: 100,
    createdAt: 0,
    updatedAt: 0,
    ...partial,
  }
}

function sleep(partial: Partial<Sleep>): Sleep {
  return {
    babyId: 1,
    type: 'nap',
    startTime: 0,
    endTime: 3600_000,
    createdAt: 0,
    updatedAt: 0,
    ...partial,
  }
}

function diaper(partial: Partial<DiaperChange>): DiaperChange {
  return {
    babyId: 1,
    type: 'wet',
    time: 0,
    createdAt: 0,
    updatedAt: 0,
    ...partial,
  }
}

function pumping(partial: Partial<Pumping>): Pumping {
  return {
    babyId: 1,
    side: 'left',
    startTime: 0,
    amount: 80,
    duration: 15 * 60_000,
    createdAt: 0,
    updatedAt: 0,
    ...partial,
  }
}

function ds(partial: Partial<RecordDatasets>): RecordDatasets {
  return { feedings: [], diapers: [], pumpings: [], sleeps: [], ...partial }
}

describe('stats aggregation', () => {
  const now = new Date(2026, 7, 20, 12, 0).getTime()
  const day0 = startOfDay(now)
  const day1 = day0 + DAY

  it('buildDailySeries 按天分桶聚合喂养', () => {
    const days = buildDailySeries(
      ds({
        feedings: [
          feed({ type: 'bottle_formula', startTime: day0 + 1, amount: 120 }),
          feed({ type: 'bottle_breastmilk', startTime: day0 + 2, amount: 60 }),
          feed({ type: 'breast', side: 'both', startTime: day1 + 1 }),
        ],
      }),
      day0,
      day1 + DAY,
    )
    expect(days.length).toBe(2)
    const d0 = days[0]
    expect(d0.feedCount).toBe(2)
    expect(d0.breastCount).toBe(0)
    expect(d0.bottleCount).toBe(2)
    expect(d0.totalMilkAmount).toBe(180)
    expect(d0.formulaAmount).toBe(120)
    expect(d0.breastMilkAmount).toBe(60)
    const d1 = days[1]
    expect(d1.feedCount).toBe(1)
    expect(d1.breastCount).toBe(1)
    expect(d1.totalMilkAmount).toBe(0)
  })

  it('buildDailySeries 睡眠跨天按每日重叠时长分摊', () => {
    const days = buildDailySeries(
      ds({ sleeps: [sleep({ startTime: day0 + 20 * 3600_000, endTime: day0 + 26 * 3600_000 })] }),
      day0,
      day1 + DAY,
    )
    expect(days[0].sleepMs).toBe(4 * 3600_000)
    expect(days[1].sleepMs).toBe(2 * 3600_000)
  })

  it('buildDailySeries 跨零点睡眠计入次日（今日不再漏算 0 点后时长）', () => {
    const days = buildDailySeries(
      ds({ sleeps: [sleep({ startTime: day0 - 2 * 3600_000, endTime: day0 + 5 * 3600_000 })] }),
      day0,
      day1 + DAY,
    )
    expect(days[0].sleepMs).toBe(5 * 3600_000)
  })

  it('buildDailySeries 未结束的睡眠按 now 截断', () => {
    const at = day0 + 7 * 3600_000
    const days = buildDailySeries(
      ds({ sleeps: [sleep({ startTime: day0 + 5 * 3600_000, endTime: undefined })] }),
      day0,
      day1 + DAY,
      at,
    )
    expect(days[0].sleepMs).toBe(2 * 3600_000)
  })

  it('buildDailySeries 超过一天的长睡眠按天拆分', () => {
    const days = buildDailySeries(
      ds({ sleeps: [sleep({ startTime: day0 + 22 * 3600_000, endTime: day0 + 50 * 3600_000 })] }),
      day0,
      day0 + 3 * DAY,
    )
    expect(days.map((d) => d.sleepMs)).toEqual([2 * 3600_000, 24 * 3600_000, 2 * 3600_000])
  })

  it('buildDailySeries 尿布 wet/dirty/both 分别计数', () => {
    const days = buildDailySeries(
      ds({
        diapers: [
          diaper({ type: 'wet', time: day0 + 1 }),
          diaper({ type: 'dirty', time: day0 + 2 }),
          diaper({ type: 'both', time: day0 + 3 }),
        ],
      }),
      day0,
      day1,
    )
    expect(days[0].diaperCount).toBe(3)
    expect(days[0].wetCount).toBe(2)
    expect(days[0].dirtyCount).toBe(2)
  })

  it('buildDailySeries 吸奶聚合奶量与时长', () => {
    const days = buildDailySeries(
      ds({ pumpings: [pumping({ startTime: day0 + 1, amount: 80, duration: 20 * 60_000 })] }),
      day0,
      day1,
    )
    expect(days[0].pumpCount).toBe(1)
    expect(days[0].pumpAmount).toBe(80)
    expect(days[0].pumpMs).toBe(20 * 60_000)
  })

  it('aggregateRange 汇总多日数据', () => {
    const agg = aggregateRange(
      ds({ feedings: [feed({ startTime: day0, amount: 100 }), feed({ startTime: day1, amount: 50 })] }),
      day0,
      day1 + DAY,
    )
    expect(agg.dayCount).toBe(2)
    expect(agg.totalMilkAmount).toBe(150)
    expect(agg.feedCount).toBe(2)
    expect(agg.formulaAmount).toBe(150)
  })

  it('compareRanges 计算变化百分比与每日均值', () => {
    const current = aggregateRange(ds({ feedings: [feed({ startTime: day0, amount: 120 })] }), day0, day1 + DAY)
    const previous = aggregateRange(ds({ feedings: [feed({ startTime: day0 - DAY, amount: 60 })] }), day0 - DAY, day0)
    const result = compareRanges(current, previous)
    const milk = result.find((r) => r.key === 'totalMilkAmount')!
    expect(milk.current).toBe(120)
    expect(milk.previous).toBe(60)
    expect(milk.change).toBe(100)
    expect(milk.dailyAvg).toBe(60)
  })

  it('compareRanges previous 为 0 时 change 为 null', () => {
    const current = aggregateRange(ds({ feedings: [feed({ startTime: day0, amount: 120 })] }), day0, day1 + DAY)
    const previous = aggregateRange(ds({}), day0 - DAY, day0)
    const result = compareRanges(current, previous)
    expect(result.find((r) => r.key === 'totalMilkAmount')!.change).toBeNull()
  })
})

describe('RANGE_PRESETS', () => {
  const now = new Date(2026, 7, 20, 12, 0).getTime()

  it('各预设 [start,end) 合法且 start < end', () => {
    for (const p of RANGE_PRESETS) {
      const [s, e] = p.getRange(now)
      expect(Number.isFinite(s), p.key).toBe(true)
      expect(Number.isFinite(e), p.key).toBe(true)
      expect(e, p.key).toBeGreaterThan(s)
    }
  })

  it('today 从当天 0 点到次日 0 点', () => {
    const p = RANGE_PRESETS.find((x) => x.key === 'today')!
    const [s, e] = p.getRange(now)
    expect(s).toBe(startOfDay(now))
    expect(e).toBe(s + DAY)
  })

  it('month 从当月 1 日到今天结束，天数只算已过去的日子', () => {
    const p = RANGE_PRESETS.find((x) => x.key === 'month')!
    const [s, e] = p.getRange(now)
    expect(s).toBe(new Date(2026, 7, 1).getTime())
    // now = 8 月 20 日：区间到 8 月 21 日 0 点（含 20 日），共 20 天而不是整月 31 天
    expect(e).toBe(new Date(2026, 7, 21).getTime())
    expect(buildDailySeries(ds({}), s, e, now)).toHaveLength(20)
  })

  it('all 上下界均为有限值且 start < end', () => {
    const p = RANGE_PRESETS.find((x) => x.key === 'all')!
    const [s, e] = p.getRange(now)
    expect(Number.isFinite(s)).toBe(true)
    expect(Number.isFinite(e)).toBe(true)
    expect(e).toBeGreaterThan(s)
    // 不应再返回 MAX_SAFE_INTEGER（startOfDay 会得到 NaN，日序列变空）
    expect(e).toBeLessThan(Number.MAX_SAFE_INTEGER)
  })
})

describe('earliestRecordStart', () => {
  it('取所有记录与额外时间戳中的最早一天', () => {
    const base = new Date(2026, 0, 10, 15, 0, 0).getTime()
    const ds: RecordDatasets = {
      feedings: [feed({ startTime: base })],
      diapers: [{ babyId: 1, type: 'wet', time: base - DAY, createdAt: 0, updatedAt: 0 }],
      pumpings: [],
      sleeps: [{ babyId: 1, startTime: base + DAY, createdAt: 0, updatedAt: 0 } as Sleep],
    }
    expect(earliestRecordStart(ds)).toBe(startOfDay(base - DAY))
    expect(earliestRecordStart(ds, [base - 3 * DAY])).toBe(startOfDay(base - 3 * DAY))
  })

  it('忽略非法时间戳，空数据集返回 null', () => {
    const ds: RecordDatasets = { feedings: [], diapers: [], pumpings: [], sleeps: [] }
    expect(earliestRecordStart(ds)).toBeNull()
    expect(earliestRecordStart(ds, [0, -1, Number.NaN])).toBeNull()
  })

  it('十万条记录下仍能正确取最小值（不展开大数组）', () => {
    const base = new Date(2026, 0, 1).getTime()
    const feedings = Array.from({ length: 100_000 }, (_, i) =>
      feed({ startTime: base + i * 60_000 }),
    )
    const ds: RecordDatasets = { feedings, diapers: [], pumpings: [], sleeps: [] }
    expect(earliestRecordStart(ds)).toBe(startOfDay(base))
  })
})

describe('buildDailySeries 区间预筛', () => {
  it('区间外记录不参与分桶，边界按 [start, end) 处理', () => {
    const base = new Date(2026, 0, 10).getTime()
    const ds: RecordDatasets = {
      feedings: [
        feed({ startTime: base - DAY * 50 }),
        feed({ startTime: base }),
        feed({ startTime: base + DAY }),
        feed({ startTime: base + DAY * 3 }),
      ],
      diapers: [],
      pumpings: [],
      sleeps: [],
    }
    const days = buildDailySeries(ds, base, base + DAY * 3, base + DAY * 3)
    expect(days).toHaveLength(3)
    expect(days.map((d) => d.feedCount)).toEqual([1, 1, 0])
  })

  it('起点不在零点时仍按自然日归桶（与旧实现一致）', () => {
    const base = new Date(2026, 0, 10).getTime()
    const noon = base + 12 * 3600_000
    const ds: RecordDatasets = {
      feedings: [feed({ startTime: base + 3600_000 })],
      diapers: [],
      pumpings: [],
      sleeps: [],
    }
    const days = buildDailySeries(ds, noon, noon + DAY, noon + DAY)
    expect(days).toHaveLength(1)
    expect(days[0].feedCount).toBe(1)
  })
})

describe('buildDailySeries 日缓存', () => {
  it('升序 / 倒序 / 乱序输入的分桶结果一致', () => {
    const base = new Date(2026, 0, 10).getTime()
    const feedings = Array.from({ length: 240 }, (_, i) =>
      feed({ startTime: base + i * 30 * 60_000, amount: 100 + (i % 7) }),
    )
    const range: [number, number] = [base, base + 5 * DAY]
    const run = (list: typeof feedings) =>
      buildDailySeries({ feedings: list, diapers: [], pumpings: [], sleeps: [] }, range[0], range[1], range[1])
    const ascending = run(feedings)
    expect(ascending.reduce((s, d) => s + d.feedCount, 0)).toBe(240)
    expect(run([...feedings].reverse())).toEqual(ascending)
    const rotated = [...feedings.slice(80), ...feedings.slice(0, 80)]
    expect(run(rotated)).toEqual(ascending)
  })
})
