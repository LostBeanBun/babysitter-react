/**
 * 照护卡三行：数值、提示、补充信息、状态色调与点击回填。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import type { CarePlan } from '@/services/carePlan'
import type { TodayStats } from '@/services/todayStats'
import type { DailyGuide } from '@/utils/dailyGuides'
import { MS_PER_HOUR } from '@/constants'
import CarePlanRows, { type CarePlanRowsProps } from './CarePlanRows'

const t = (key: string, named?: Record<string, unknown>) => i18n.t(key, named ?? {})
const NOW = new Date(2026, 11, 3, 12, 0, 0).getTime()

const STATS: TodayStats = {
  totalMilk: 240,
  feedCount: 3,
  pumpCount: 1,
  pumpTotal: 120,
  bottleBreastmilkTotal: 60,
  breastStock: 60,
  sleepMs: 2 * MS_PER_HOUR,
  diaperCount: 4,
}

const GUIDE: DailyGuide = {
  milk: '500-800 ml',
  feedCount: '6-8 次',
  sleep: '12-16 小时',
  diaper: '6-8 次',
  pump: '3-4 次',
}

function makePlan(overrides: Partial<CarePlan> = {}): CarePlan {
  return {
    feeding: {
      lastFeeding: null,
      lastAt: NOW - 2 * MS_PER_HOUR,
      nextAt: NOW + MS_PER_HOUR,
      amount: 120,
      overdue: false,
      activeSince: null,
      intervalMs: 3 * MS_PER_HOUR,
    },
    sleep: {
      lastSleep: null,
      lastEndAt: NOW - MS_PER_HOUR,
      awakeMs: MS_PER_HOUR,
      activeSince: null,
      wakeMinMs: MS_PER_HOUR,
      wakeMaxMs: 2 * MS_PER_HOUR,
      overAwake: false,
    },
    diaper: { lastAt: NOW - MS_PER_HOUR, overdue: false },
    todo: { vaccine: null, vaccineCount: 0, medicationCount: 0, lastMedication: null },
    hasRecords: true,
    ...overrides,
  }
}

let rendered: RenderResult | null = null

async function mountRows(overrides: Partial<CarePlanRowsProps> = {}): Promise<void> {
  rendered = render(
    <CarePlanRows
      plan={makePlan()}
      stats={STATS}
      guide={GUIDE}
      now={NOW}
      onAdd={() => {}}
      {...overrides}
    />,
  )
  await flush()
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('CarePlanRows', () => {
  it('渲染三行照护项与今日汇总提示', async () => {
    await mountRows()
    const text = document.body.textContent ?? ''
    expect(text).toContain(t('care.feeding'))
    expect(text).toContain(t('care.sleep'))
    expect(text).toContain(t('care.diaper'))
    expect(text).toContain(t('care.todayMilk', { amount: '240 ml', count: 3 }))
    expect(text).toContain(t('care.todaySleep', { duration: '2小时' }))
    expect(text).toContain(t('care.todayDiaper', { count: 4 }))
  })

  it('有月龄参考时补充每日建议，无参考时隐藏', async () => {
    await mountRows()
    expect(document.body.textContent).toContain(t('care.dailyGuide', { guide: GUIDE.milk }))
    rendered!.unmount()
    rendered = null
    await mountRows({ guide: null })
    expect(document.body.textContent).not.toContain(t('care.dailyGuide', { guide: GUIDE.milk }))
  })

  it('进行中与需关注状态传递到对应行', async () => {
    const plan = makePlan()
    plan.feeding.activeSince = NOW - 30 * 60_000
    plan.sleep.overAwake = true
    await mountRows({ plan })
    const values = Array.from(document.body.querySelectorAll('[class*="care-value"]'))
    expect(values[0]?.className).toContain('care-value--live')
    expect(values[1]?.className).toContain('care-value--attention')
    expect(document.body.textContent).toContain(
      t('care.awakeHint', { range: '1小时–2小时' }),
    )
  })

  it('点击每一行回填对应记录类型', async () => {
    const onAdd = vi.fn()
    await mountRows({ onAdd })
    const buttons = Array.from(document.body.querySelectorAll('button'))
    expect(buttons).toHaveLength(3)
    buttons[0]!.click()
    buttons[1]!.click()
    buttons[2]!.click()
    expect(onAdd.mock.calls.map((c) => c[0])).toEqual(['feeding', 'sleep', 'diaper'])
  })
})
