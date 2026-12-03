/**
 * 统计页「趋势」卡片：5 张趋势图配置、成长曲线参数与数据说明。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import type { DayAggregate } from '@/services/stats'
import type { GrowthRecord } from '@/types'
import TrendCard from './TrendCard'

const t = (key: string) => i18n.t(key)

vi.mock('@/components/charts/ChartCard', () => ({
  default: (props: { title: string; subtitle?: string; option: { series?: unknown[] } }) => (
    <div
      className="chart-stub"
      data-title={props.title}
      data-subtitle={props.subtitle ?? ''}
      data-series={Array.isArray(props.option.series) ? props.option.series.length : -1}
    />
  ),
}))

vi.mock('@/components/charts/GrowthCurveCharts', () => ({
  default: (props: { babyName: string; gender?: string; birthDate?: string; records: GrowthRecord[] }) => (
    <div
      className="growth-stub"
      data-baby={props.babyName}
      data-gender={props.gender ?? ''}
      data-birth={props.birthDate ?? ''}
      data-records={props.records.length}
    />
  ),
}))

function day(date: string, dayStart: number): DayAggregate {
  return {
    date,
    dayStart,
    bottleAmount: 120,
    breastMilkAmount: 0,
    formulaAmount: 120,
    totalMilkAmount: 120,
    breastCount: 0,
    bottleCount: 1,
    feedCount: 1,
    sleepMs: 3600_000,
    diaperCount: 1,
    wetCount: 1,
    dirtyCount: 0,
    pumpAmount: 0,
    pumpCount: 0,
    pumpMs: 0,
    solidFoodCount: 0,
    medicationCount: 0,
    temperatureCount: 0,
    temperatureAvg: 0,
  }
}

const DAYS: DayAggregate[] = [day('2026-01-01', Date.UTC(2026, 0, 1)), day('2026-01-02', Date.UTC(2026, 0, 2))]

const RECORDS: GrowthRecord[] = [
  { id: 1, babyId: 1, date: Date.UTC(2026, 0, 1), weight: 6.2, createdAt: 0, updatedAt: 0 },
]

let rendered: RenderResult | null = null

async function mountCard(): Promise<void> {
  rendered = render(
    <TrendCard
      days={DAYS}
      rangeLabel="近 7 天"
      babyName="小糯米"
      gender="girl"
      birthDate="2025-11-01"
      records={RECORDS}
    />,
  )
  await flush()
}

function charts(): HTMLElement[] {
  return Array.from(document.body.querySelectorAll<HTMLElement>('.chart-stub'))
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('TrendCard', () => {
  it('渲染 5 张趋势图，副标题带所选区间', async () => {
    await mountCard()
    expect(charts()).toHaveLength(5)
    const titles = charts().map((el) => el.dataset.title)
    expect(titles).toEqual([
      t('stats.charts.milkTitle'),
      t('stats.charts.sleepTitle'),
      t('stats.charts.diaperTitle'),
      t('stats.charts.pumpTitle'),
      t('stats.charts.temperatureTitle'),
    ])
    expect(charts()[0]!.dataset.subtitle).toContain('近 7 天')
    expect(charts()[0]!.dataset.subtitle).toContain(t('stats.charts.milkSub'))
    expect(charts()[2]!.dataset.subtitle).toContain(t('stats.charts.diaperSub'))
    expect(charts()[4]!.dataset.subtitle).toContain(t('stats.charts.temperatureSub'))
    expect(charts()[1]!.dataset.subtitle).toBe('近 7 天')
  })

  it('为每张图生成含数据的 ECharts 配置', async () => {
    await mountCard()
    for (const chart of charts()) {
      expect(Number(chart.dataset.series)).toBeGreaterThan(0)
    }
  })

  it('成长曲线接收宝宝信息与成长记录', async () => {
    await mountCard()
    const growth = document.body.querySelector<HTMLElement>('.growth-stub')
    expect(growth?.dataset.baby).toBe('小糯米')
    expect(growth?.dataset.gender).toBe('girl')
    expect(growth?.dataset.birth).toBe('2025-11-01')
    expect(growth?.dataset.records).toBe('1')
  })

  it('渲染数据说明', async () => {
    await mountCard()
    expect(document.body.textContent).toContain(t('stats.noteText'))
  })
})
