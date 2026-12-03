/**
 * 统计页「月报」卡片：月份切换、汇总指标、环比色调、照护洞察、成长速度与打印。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { click, flush, render, type RenderResult } from '@/test/render'
import type { RangeAggregate, RecordDatasets } from '@/services/stats'
import type { Baby, GrowthRecord } from '@/types'
import MonthlyCard from './MonthlyCard'

const { buildMonthlyReport, buildCareInsights, buildGrowthVelocity } = vi.hoisted(() => ({
  buildMonthlyReport: vi.fn(),
  buildCareInsights: vi.fn(),
  buildGrowthVelocity: vi.fn(),
}))

vi.mock('@/services/monthlyReport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/monthlyReport')>()),
  buildMonthlyReport,
  buildCareInsights,
  buildGrowthVelocity,
}))

const t = (key: string, params?: Record<string, unknown>) => i18n.t(key, params ?? {})

const NOW = new Date(2026, 0, 8, 12, 0).getTime()
const MONTH_START = new Date(2026, 0, 1).getTime()
const PREV_START = new Date(2025, 11, 1).getTime()

const DATASETS: RecordDatasets = {
  feedings: [],
  diapers: [],
  pumpings: [],
  sleeps: [],
  solidFoods: [],
  medications: [],
  temperatures: [],
}

const BABY: Baby = {
  id: 1,
  name: '小糯米',
  gender: 'girl',
  birthDate: '2025-11-01',
  avatar: '👶',
  avatarColor: '#F2A28C',
  createdAt: 0,
}

const GROWTHS: GrowthRecord[] = [
  { id: 1, babyId: 1, date: MONTH_START + 86400_000, weight: 6.2, createdAt: 0, updatedAt: 0 },
]

function aggregate(partial: Partial<RangeAggregate> = {}): RangeAggregate {
  return {
    dayCount: 8,
    totalMilkAmount: 800,
    breastMilkAmount: 320,
    formulaAmount: 480,
    feedCount: 16,
    breastCount: 8,
    bottleCount: 8,
    sleepMs: 80 * 3600_000,
    diaperCount: 48,
    wetCount: 32,
    dirtyCount: 16,
    pumpAmount: 240,
    pumpCount: 4,
    pumpMs: 80 * 60_000,
    solidFoodCount: 6,
    medicationCount: 2,
    temperatureCount: 1,
    ...partial,
  }
}

function monthlyFixture(hasData = true) {
  return {
    hasData,
    current: aggregate(),
    previousRange: { start: PREV_START, end: MONTH_START },
    growthCount: 2,
    rows: [
      {
        key: 'totalMilkAmount',
        label: 'stats.summary.totalMilk',
        currentDaily: 100,
        previousDaily: 80,
        change: 25,
      },
      {
        key: 'sleepMs',
        label: 'stats.summary.sleepMs',
        currentDaily: 10 * 3600_000,
        previousDaily: 10 * 3600_000,
        change: null,
      },
    ],
  }
}

let rendered: RenderResult | null = null

async function mountCard(monthOffset = 0): Promise<{ changes: number[] }> {
  const changes: number[] = []
  rendered = render(
    <MonthlyCard
      datasets={DATASETS}
      growths={GROWTHS}
      activeBaby={BABY}
      now={NOW}
      monthOffset={monthOffset}
      onMonthOffsetChange={(value) => changes.push(value)}
    />,
  )
  await flush()
  return { changes }
}

function buttonByLabel(label: string): HTMLButtonElement {
  const btn = document.body.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)
  if (!btn) throw new Error(`未找到按钮：${label}`)
  return btn
}

function stubReducedMotion(): void {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(performance.now())
    return 0
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
}

beforeEach(() => {
  stubReducedMotion()
  buildMonthlyReport.mockReturnValue(monthlyFixture())
  buildCareInsights.mockReturnValue({
    sleep: { avgDailyMs: 9 * 3600_000, avgBedtimeMinutes: 90, nightWakes: 2 },
    feed: { avgIntervalMs: 3 * 3600_000, avgDailyAmount: 600 },
    diaper: { avgDailyCount: 8.2, wetShare: 0.7 },
  })
  buildGrowthVelocity.mockReturnValue([
    {
      field: 'weight',
      labelKey: 'stats.babyWeight',
      rate: 120,
      rateUnit: 'g/week',
      percentile: 60,
      percentileDelta: 5,
    },
  ])
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('MonthlyCard', () => {
  it('展示当月汇总、6 项指标与月份标签', async () => {
    await mountCard()
    expect(document.body.querySelector('[class*="month-label"]')?.textContent).toContain('2026')
    expect(document.body.querySelectorAll('[class*="summary-item"]')).toHaveLength(6)
    expect(document.body.querySelector('[class*="overview-sub"]')?.textContent).toContain('8')
    expect(document.body.textContent).toContain(t('stats.summary.totalMilk'))
  })

  it('上月 / 下月切换通过回调发出', async () => {
    const { changes } = await mountCard(-1)
    click(buttonByLabel(t('stats.monthly.prevMonth')))
    click(buttonByLabel(t('stats.monthly.nextMonth')))
    const back = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(t('stats.monthly.backToCurrent')),
    )!
    click(back)
    expect(changes).toEqual([-2, 0, 0])
  })

  it('本月禁用下月按钮', async () => {
    await mountCard(0)
    expect(buttonByLabel(t('stats.monthly.nextMonth')).disabled).toBe(true)
  })

  it('环比行按升 / 持平区分色调，并展示上月日均', async () => {
    await mountCard()
    const rows = document.body.querySelectorAll('li[class*="month-row"]')
    expect(rows).toHaveLength(2)
    const changes = document.body.querySelectorAll<HTMLElement>('[class*="month-row-change"]')
    expect(changes[0]!.className).toContain('up')
    expect(changes[0]!.textContent).toContain('+25.0%')
    expect(changes[1]!.className).toContain('none')
    expect(changes[1]!.textContent).toContain('—')
    expect(document.body.textContent).toContain(t('stats.monthly.previousDaily', { value: '80 ml' }))
  })

  it('照护洞察与成长速度按服务层结果渲染', async () => {
    await mountCard()
    const care = Array.from(document.body.querySelectorAll('[class*="care-item"]')).map(
      (el) => el.textContent,
    )
    expect(care).toHaveLength(7)
    expect(care[0]).toContain(t('stats.monthly.insightSleep', { duration: '9小时' }))
    expect(care[1]).toContain(t('stats.monthly.insightBedtime', { time: '19:30' }))
    const velocity = document.body.querySelector('[class*="velocity-item"]')
    expect(velocity?.textContent).toContain(t('stats.monthly.rateWeight', { value: 120 }))
    expect(velocity?.textContent).toContain('60')
  })

  it('打印按钮调用 window.print', async () => {
    const print = vi.fn()
    vi.stubGlobal('print', print)
    await mountCard()
    const btn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(t('stats.monthly.print')),
    )!
    click(btn)
    expect(print).toHaveBeenCalledTimes(1)
  })

  it('无数据时展示空态', async () => {
    buildMonthlyReport.mockReturnValue(monthlyFixture(false))
    await mountCard()
    expect(document.body.querySelectorAll('[class*="summary-item"]')).toHaveLength(0)
    expect(document.body.textContent).toContain(t('stats.monthly.noData'))
  })
})
