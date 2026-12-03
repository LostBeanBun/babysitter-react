/**
 * 月报正文：汇总指标、上月对比行、照护小结、成长速度与打印入口。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import type { GrowthVelocityItem, MonthlyMetricRow } from '@/services/monthlyReport'
import MonthlyReportBody from './MonthlyReportBody'

const t = (key: string, named?: Record<string, unknown>) => i18n.t(key, named ?? {})

const ROWS: MonthlyMetricRow[] = [
  {
    key: 'totalMilkAmount',
    label: 'stats.compare.totalMilk',
    current: 21000,
    previous: 18000,
    currentDaily: 700,
    previousDaily: 600,
    change: 16.7,
  },
  {
    key: 'sleepMs',
    label: 'stats.compare.sleepMs',
    current: 0,
    previous: 0,
    currentDaily: 0,
    previousDaily: 0,
    change: null,
  },
]

const VELOCITY: GrowthVelocityItem[] = [
  {
    field: 'weight',
    labelKey: 'stats.monthly.growthWeight',
    unit: 'kg',
    latestValue: 7.6,
    previousValue: 7.2,
    rate: 150,
    rateUnit: 'g/week',
    percentile: 55,
    previousPercentile: 50,
    percentileDelta: 5,
  },
]

let rendered: RenderResult | null = null

async function mountBody(props: Record<string, unknown> = {}): Promise<void> {
  rendered = render(
    <MonthlyReportBody
      monthDays={30}
      summaryItems={[
        { label: t('stats.summary.totalMilk'), num: 21000, format: (n: number) => `${n}ml`, sub: '2026 年 12 月' },
      ]}
      rows={ROWS}
      previousLabel="2026 年 11 月"
      careRows={[{ key: 'sleep', icon: '😴', text: '日均睡眠 13 小时' }]}
      velocity={VELOCITY}
      {...props}
    />,
  )
  await flush()
}

/** CountUp 在挂载时读取 matchMedia 与 rAF；测试固定为减少动态效果、无动画 */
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
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('MonthlyReportBody', () => {
  it('渲染汇总、上月对比、照护与成长速度', async () => {
    await mountBody()
    const text = document.body.textContent ?? ''
    expect(text).toContain(t('stats.monthly.sub', { days: 30 }))
    expect(text).toContain(t('stats.summary.totalMilk'))
    expect(text).toContain(t('stats.monthly.compareTitle', { previous: '2026 年 11 月' }))
    expect(text).toContain('+16.7%')
    expect(text).toContain(t('stats.monthly.previousDaily', { value: '0分钟' }))
    expect(text).toContain('日均睡眠 13 小时')
    expect(text).toContain(t('stats.monthly.rateWeight', { value: 150 }))
    expect(text).toContain(t('stats.monthly.percentile', { value: 55 }))
    expect(text).toContain('+5')
  })

  it('无照护小结时显示空态文案', async () => {
    await mountBody({ careRows: [] })
    expect(document.body.textContent).toContain(t('stats.monthly.noInsight'))
  })

  it('无成长速度时不渲染成长小节', async () => {
    await mountBody({ velocity: [] })
    expect(document.body.textContent).not.toContain(t('stats.monthly.growthTitle'))
  })

  it('点击打印按钮调用 window.print', async () => {
    const print = vi.fn()
    vi.stubGlobal('print', print)
    await mountBody()
    const btn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(t('stats.monthly.print')),
    )!
    btn.click()
    await flush()
    expect(print).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})
