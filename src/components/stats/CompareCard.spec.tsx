/**
 * 统计页「对比」卡片：指标数值、变化百分比色调与上一周期文案。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import type { ComparisonResult } from '@/services/stats'
import CompareCard from './CompareCard'

const t = (key: string, params?: Record<string, unknown>) => i18n.t(key, params ?? {})

const COMPARISONS: ComparisonResult[] = [
  {
    key: 'totalMilkAmount',
    label: 'stats.summary.totalMilk',
    current: 620,
    previous: 500,
    change: 24,
    dailyAvg: 88.6,
  },
  {
    key: 'sleepMs',
    label: 'stats.summary.sleepMs',
    current: 10 * 3600_000,
    previous: 11 * 3600_000,
    change: -9,
    dailyAvg: 10 * 3600_000,
  },
  {
    key: 'feedCount',
    label: 'stats.summary.feedCount',
    current: 8,
    previous: 8,
    change: null,
    dailyAvg: 8,
  },
]

let rendered: RenderResult | null = null

async function mountCard(): Promise<void> {
  rendered = render(<CompareCard comparisons={COMPARISONS} rangeLabel="近 7 天" />)
  await flush()
}

/** CountUp 在 reduce 下直接显示终值，便于断言格式化结果 */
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

function changes(): HTMLSpanElement[] {
  return Array.from(document.body.querySelectorAll<HTMLSpanElement>('[class*="compare-change"]')).filter(
    (el) => !el.className.includes('row'),
  )
}

beforeEach(stubReducedMotion)

afterEach(() => {
  rendered?.unmount()
  rendered = null
  vi.unstubAllGlobals()
})

describe('CompareCard', () => {
  it('渲染三项对比与所选区间副标题', async () => {
    await mountCard()
    const sub = document.body.querySelector('[class*="overview-sub"]')
    expect(sub?.textContent).toContain('近 7 天')
    expect(document.body.querySelectorAll('[class*="compare-item"]')).toHaveLength(3)
    const text = document.body.textContent ?? ''
    expect(text).toContain(t('stats.summary.totalMilk'))
    expect(text).toContain(t('stats.summary.sleepMs'))
  })

  it('按指标类型格式化当前值', async () => {
    await mountCard()
    const values = Array.from(document.body.querySelectorAll('[class*="compare-value"]')).map(
      (el) => el.textContent,
    )
    expect(values).toEqual(['620 ml', '10小时', t('common.times', { n: 8 })])
  })

  it('变化百分比按升/降/持平区分色调', async () => {
    await mountCard()
    const items = changes()
    expect(items).toHaveLength(3)
    expect(items[0]!.className).toContain('up')
    expect(items[0]!.textContent).toContain('+24.0%')
    expect(items[1]!.className).toContain('down')
    expect(items[1]!.textContent).toContain('-9.0%')
    expect(items[2]!.className).toContain('none')
    expect(items[2]!.textContent).toContain('—')
  })

  it('上一周期文案展示「上一周期 → 当前周期」', async () => {
    await mountCard()
    const prev = document.body.querySelectorAll<HTMLElement>('[class*="compare-prev"]')
    expect(prev).toHaveLength(3)
    expect(prev[0]!.textContent).toContain('500 ml → 620 ml')
    expect(prev[0]!.title).toBe(prev[0]!.textContent?.trim())
  })
})
