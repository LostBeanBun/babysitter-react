import type { Feeding, DiaperChange, Pumping, Sleep, SolidFood, Medication, Temperature } from '@/types'
import { startOfDay, startOfMonth, endOfMonth, formatDate } from '@/utils/format'
import { overlapMs, endOf } from '@/utils/interval'
import { MS_PER_DAY, MS_PER_HOUR } from '@/constants'

/** 统计用的记录数据集 */
export interface RecordDatasets {
  feedings: Feeding[]
  diapers: DiaperChange[]
  pumpings: Pumping[]
  sleeps: Sleep[]
  solidFoods?: SolidFood[]
  medications?: Medication[]
  temperatures?: Temperature[]
}

/** 单日聚合数据 */
export interface DayAggregate {
  date: string // YYYY-MM-DD
  dayStart: number
  /** 总瓶喂奶量 ml（瓶喂母乳 + 配方奶） */
  bottleAmount: number
  breastMilkAmount: number
  formulaAmount: number
  /** 总奶量（含亲喂估算 0 + 瓶喂） */
  totalMilkAmount: number
  /** 亲喂次数（左/右/双） */
  breastCount: number
  /** 瓶喂次数 */
  bottleCount: number
  /** 喂养总次数 */
  feedCount: number
  /** 睡眠时长 ms */
  sleepMs: number
  /** 尿布更换总数 */
  diaperCount: number
  wetCount: number
  dirtyCount: number
  /** 吸奶总量 ml */
  pumpAmount: number
  /** 吸奶次数 */
  pumpCount: number
  /** 吸奶总时长 ms */
  pumpMs: number
  /** 辅食次数 */
  solidFoodCount: number
  /** 用药次数 */
  medicationCount: number
  /** 体温测量次数 */
  temperatureCount: number
  /** 当日体温平均值 ℃（无记录为 0） */
  temperatureAvg: number
}

/** 区间聚合（含奶量细分） */
export interface RangeAggregate {
  dayCount: number
  totalMilkAmount: number
  breastMilkAmount: number
  formulaAmount: number
  feedCount: number
  breastCount: number
  bottleCount: number
  sleepMs: number
  diaperCount: number
  wetCount: number
  dirtyCount: number
  pumpAmount: number
  pumpCount: number
  pumpMs: number
  solidFoodCount: number
  medicationCount: number
  temperatureCount: number
}

/** 区间聚合中按日累加的指标键（汇总/对比的单一来源） */
const RANGE_METRIC_KEYS = [
  'totalMilkAmount',
  'breastMilkAmount',
  'formulaAmount',
  'feedCount',
  'breastCount',
  'bottleCount',
  'sleepMs',
  'diaperCount',
  'wetCount',
  'dirtyCount',
  'pumpAmount',
  'pumpCount',
  'pumpMs',
  'solidFoodCount',
  'medicationCount',
  'temperatureCount',
] as const satisfies readonly (keyof RangeAggregate)[]

type RangeMetrics = Omit<RangeAggregate, 'dayCount'>

function emptyMetrics(): RangeMetrics {
  const m = {} as RangeMetrics
  for (const k of RANGE_METRIC_KEYS) m[k] = 0
  return m
}

/** 生成空聚合 */
export function emptyDay(dayStart: number): DayAggregate {
  return {
    date: formatDate(dayStart),
    dayStart,
    bottleAmount: 0,
    ...emptyMetrics(),
    temperatureAvg: 0,
  }
}

/**
 * 按日遍历记录并归桶（dayMap 命中才处理）。
 *
 * 先用原始时间戳做区间预筛：区间两端都是本地零点，因此
 * `time < startDay || time >= endDay` 与「startOfDay(time) 不在 dayMap」完全等价，
 * 但可以跳过区间外的记录，省掉每条一次 Date 分配 + 取整。
 * 近 7 天这类窄区间只处理约 1/50 的记录（此前每条记录都会算一次 startOfDay）。
 */
function forEachDay<T>(
  list: T[],
  dayMap: Map<number, DayAggregate>,
  startDay: number,
  endDay: number,
  getTime: (item: T) => number,
  reduce: (day: DayAggregate, item: T) => void,
): void {
  // 记录通常按时间升序（Dexie 复合索引顺序）：同一自然日内复用上一次的日边界，
  // 只有跨天时才重新算 startOfDay，避免每条记录都分配一个 Date。
  // 命中条件 `time ∈ [当日零点, 次日零点)` 本身就能保证桶正确，与记录是否有序无关；
  // 非升序数据走逐条计算的慢路径，避免缓存反复失效反而更慢。
  const ascending = list.length < 2 || getTime(list[0]) <= getTime(list[list.length - 1])
  if (!ascending) {
    for (const item of list) {
      const time = getTime(item)
      if (time < startDay || time >= endDay) continue
      const d = dayMap.get(startOfDay(time))
      if (d) reduce(d, item)
    }
    return
  }
  let cachedStart = Number.NaN
  let cachedEnd = Number.NaN
  let cachedDay: DayAggregate | undefined
  for (const item of list) {
    const time = getTime(item)
    if (time < startDay || time >= endDay) continue
    if (!(time >= cachedStart && time < cachedEnd)) {
      cachedStart = startOfDay(time)
      // +25h 必定落在次日（本地日长 23~25 小时），据此得到准确的次日零点
      cachedEnd = startOfDay(cachedStart + 25 * MS_PER_HOUR)
      cachedDay = dayMap.get(cachedStart)
    }
    if (cachedDay) reduce(cachedDay, item)
  }
}

/** 生成从 start 到 end（不含）的每日序列 */
export function buildDailySeries(
  ds: RecordDatasets,
  start: number,
  end: number,
  now: number = Date.now(),
): DayAggregate[] {
  const days: DayAggregate[] = []
  const startDay = startOfDay(start)
  const endDay = startOfDay(end)
  // 按自然日推进而非固定 24h 步长：夏令时切换的 23h / 25h 天会让
  // t += MS_PER_DAY 的桶偏移出本地零点，切换日之后记录 startOfDay 查表落空被静默丢弃
  for (let d = new Date(startDay); d.getTime() < endDay; d.setDate(d.getDate() + 1)) {
    days.push(emptyDay(d.getTime()))
  }
  const dayMap = new Map<number, DayAggregate>()
  for (const d of days) dayMap.set(d.dayStart, d)

  // 睡眠可能跨天：按与每日窗口的重叠时长分摊（未结束的按 now 截断）
  const dayEnds = days.map((d, i) => days[i + 1]?.dayStart ?? startOfDay(d.dayStart + MS_PER_DAY))
  // 按起止日直接定位重叠的桶区间，避免 O(睡眠数 × 天数) 的全量扫描
  const dayIndex = new Map(days.map((d, i) => [d.dayStart, i]))
  for (const s of ds.sleeps) {
    const sleepEnd = endOf(s.startTime, s.endTime, s.duration, now)
    if (sleepEnd <= s.startTime) continue
    const fromIdx = dayIndex.get(startOfDay(s.startTime)) ?? 0
    const toIdx = dayIndex.get(startOfDay(sleepEnd)) ?? days.length - 1
    for (let i = fromIdx; i <= toIdx && i < days.length; i++) {
      if (dayEnds[i] <= s.startTime) continue
      if (days[i].dayStart >= sleepEnd) break
      days[i].sleepMs += overlapMs(s.startTime, sleepEnd, days[i].dayStart, dayEnds[i], now)
    }
  }

  forEachDay(ds.feedings, dayMap, startDay, endDay, (f) => f.startTime, (d, f) => {
    d.feedCount++
    if (f.type === 'breast') {
      d.breastCount++
      // 亲喂量按估算：无奶量数据，仅计数
    } else {
      d.bottleCount++
      const amt = f.amount ?? 0
      d.bottleAmount += amt
      if (f.type === 'bottle_formula') {
        d.formulaAmount += amt
      } else {
        d.breastMilkAmount += amt
      }
      d.totalMilkAmount += amt
    }
  })

  forEachDay(ds.pumpings, dayMap, startDay, endDay, (p) => p.startTime, (d, p) => {
    d.pumpCount++
    d.pumpAmount += p.amount ?? 0
    d.pumpMs += p.duration ?? 0
  })

  forEachDay(ds.diapers, dayMap, startDay, endDay, (dp) => dp.time, (d, dp) => {
    d.diaperCount++
    if (dp.type === 'wet' || dp.type === 'both') d.wetCount++
    if (dp.type === 'dirty' || dp.type === 'both') d.dirtyCount++
  })

  forEachDay(ds.solidFoods ?? [], dayMap, startDay, endDay, (sf) => sf.time, (d) => {
    d.solidFoodCount++
  })

  forEachDay(ds.medications ?? [], dayMap, startDay, endDay, (m) => m.time, (d) => {
    d.medicationCount++
  })

  // 体温：每天聚合次数与均值
  forEachDay(ds.temperatures ?? [], dayMap, startDay, endDay, (tmp) => tmp.time, (d, tmp) => {
    d.temperatureCount++
    d.temperatureAvg += tmp.value
  })
  for (const d of days) {
    if (d.temperatureCount > 0) d.temperatureAvg = d.temperatureAvg / d.temperatureCount
  }

  return days
}

/** 「全部」时间范围的起点：数据集内全部记录的最早时间戳所在日（无记录返回 null） */
export function earliestRecordStart(ds: RecordDatasets, extraStamps: number[] = []): number | null {
  // 单次遍历取最小值：避免把所有记录摊平成临时数组，
  // 也避免 Math.min(...百万项) 触发参数上限（RangeError）与长时间 GC。
  let min = Infinity
  const scan = <T>(list: T[], timeOf: (item: T) => number) => {
    for (const item of list) {
      const ts = timeOf(item)
      if (Number.isFinite(ts) && ts > 0 && ts < min) min = ts
    }
  }
  scan(ds.feedings, (f) => f.startTime)
  scan(ds.diapers, (d) => d.time)
  scan(ds.pumpings, (p) => p.startTime)
  scan(ds.sleeps, (s) => s.startTime)
  scan(ds.solidFoods ?? [], (sf) => sf.time)
  scan(ds.medications ?? [], (m) => m.time)
  scan(ds.temperatures ?? [], (t) => t.time)
  for (const ts of extraStamps) {
    if (Number.isFinite(ts) && ts > 0 && ts < min) min = ts
  }
  return min === Infinity ? null : startOfDay(min)
}

/** 将每日序列汇总为区间聚合（可复用已有 days，避免二次分桶） */
export function sumDays(days: DayAggregate[]): RangeAggregate {
  const agg: RangeAggregate = { dayCount: days.length, ...emptyMetrics() }
  for (const d of days) {
    for (const k of RANGE_METRIC_KEYS) agg[k] += d[k]
  }
  return agg
}

/** 区间汇总（用于对比面板） */
export function aggregateRange(
  ds: RecordDatasets,
  start: number,
  end: number,
  now: number = Date.now(),
): RangeAggregate {
  return sumDays(buildDailySeries(ds, start, end, now))
}

/** 区间比较结果：当前 vs 上一周期 */
export interface ComparisonResult {
  key: string
  label: string
  current: number
  previous: number
  /** 变化百分比，previous 为 0 时返回 null */
  change: number | null
  /** 每日均值（当前周期） */
  dailyAvg: number
}

/** 对比指标注册表（key 对应 RangeAggregate 字段，label 为 i18n key） */
const COMPARE_METRICS = [
  { key: 'totalMilkAmount', label: 'stats.compare.totalMilk' },
  { key: 'breastMilkAmount', label: 'stats.compare.bottleMilk' },
  { key: 'formulaAmount', label: 'stats.compare.formula' },
  { key: 'feedCount', label: 'stats.compare.feedCount' },
  { key: 'breastCount', label: 'stats.compare.breastCount' },
  { key: 'sleepMs', label: 'stats.compare.sleepMs' },
  { key: 'diaperCount', label: 'stats.compare.diaperCount' },
  { key: 'pumpAmount', label: 'stats.compare.pumpAmount' },
  { key: 'pumpCount', label: 'stats.compare.pumpCount' },
  { key: 'solidFoodCount', label: 'stats.compare.solidFoodCount' },
  { key: 'medicationCount', label: 'stats.compare.medicationCount' },
  { key: 'temperatureCount', label: 'stats.compare.temperatureCount' },
] as const satisfies readonly { key: keyof RangeAggregate; label: string }[]

/** 比较两个区间各指标（label 为 i18n key） */
export function compareRanges(current: RangeAggregate, previous: RangeAggregate): ComparisonResult[] {
  return COMPARE_METRICS.map(({ key, label }) => {
    const cur = current[key]
    const prev = previous[key]
    return {
      key,
      label,
      current: cur,
      previous: prev,
      change: prev === 0 ? null : ((cur - prev) / prev) * 100,
      dailyAvg: current.dayCount > 0 ? cur / current.dayCount : 0,
    }
  })
}

/** 常用预设区间 */
export interface RangePreset {
  key: string
  label: string
  /** 返回 [start, end] 毫秒时间戳 */
  getRange: (now: number) => [number, number]
}

/** 最近 n 天（含今天）预设 */
function daysPreset(n: number, label: string): RangePreset {
  return {
    key: `${n}d`,
    label,
    getRange: (now) => {
      const todayStart = startOfDay(now)
      return [todayStart - (n - 1) * MS_PER_DAY, todayStart + MS_PER_DAY]
    },
  }
}

export const RANGE_PRESETS: RangePreset[] = [
  {
    key: 'today',
    label: 'stats.periods.today',
    getRange: (now) => {
      const s = startOfDay(now)
      return [s, s + MS_PER_DAY]
    },
  },
  daysPreset(7, 'stats.periods.week7'),
  daysPreset(14, 'stats.periods.week14'),
  daysPreset(30, 'stats.periods.week30'),
  {
    key: 'month',
    label: 'stats.periods.month',
    getRange: (now) => [startOfMonth(now), endOfMonth(now)],
  },
  {
    key: 'all',
    label: 'stats.periods.all',
    // 实际起点由视图按数据集最早记录钳制（earliestRecordStart），此处仅为占位
    getRange: (now) => [0, startOfDay(now) + MS_PER_DAY],
  },
]
