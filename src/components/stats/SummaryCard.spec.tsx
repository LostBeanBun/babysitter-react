/**
 * 统计页「总览」卡片：指标汇总、区间小结与儿保报告导出 / 分享。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { click, flush, render, type RenderResult } from '@/test/render'
import type { RangeAggregate, RecordDatasets } from '@/services/stats'
import type { Baby, GrowthRecord } from '@/types'
import SummaryCard from './SummaryCard'

const { exportReportPng, shareOrDownloadReport, buildRangeInsight, toast, babyState, growths } = vi.hoisted(() => ({
  exportReportPng: vi.fn(async (_data: Record<string, unknown>, _filename: string) => {}),
  shareOrDownloadReport: vi.fn(
      async (_blob: Blob, _filename: string, _share: { title: string; text: string }) => 'shared' as const,
    ),
  buildRangeInsight: vi.fn(),
  toast: vi.fn(),
  babyState: { activeBabyId: 1 as number | null, activeBaby: null as Baby | null },
  growths: [] as GrowthRecord[],
}))

vi.mock('@/services/report', () => ({ exportReportPng, buildReportBlob: vi.fn(async () => new Blob()) }))
vi.mock('@/services/reportShare', () => ({
  canShareReportPng: () => true,
  shareOrDownloadReport,
}))
vi.mock('@/services/insights', () => ({ buildRangeInsight }))
vi.mock('@/stores/baby', () => ({ useBabies: () => babyState }))
vi.mock('@/hooks/useRecordsLive', () => ({
  useRecordsLive: (table: string) => (table === 'growths' ? growths : []),
}))
vi.mock('@/stores/toast', () => ({ toast }))

const t = (key: string, params?: Record<string, unknown>) => i18n.t(key, params ?? {})

const NOW = new Date(2026, 0, 8, 12, 0).getTime()
const RANGE_START = new Date(2026, 0, 1).getTime()
const RANGE_END = new Date(2026, 0, 8).getTime()

const DATASETS: RecordDatasets = {
  feedings: [],
  diapers: [],
  pumpings: [],
  sleeps: [],
  solidFoods: [],
  medications: [],
  temperatures: [],
}

function aggregate(partial: Partial<RangeAggregate> = {}): RangeAggregate {
  return {
    dayCount: 7,
    totalMilkAmount: 700,
    breastMilkAmount: 280,
    formulaAmount: 420,
    feedCount: 14,
    breastCount: 7,
    bottleCount: 7,
    sleepMs: 70 * 3600_000,
    diaperCount: 42,
    wetCount: 28,
    dirtyCount: 14,
    pumpAmount: 240,
    pumpCount: 4,
    pumpMs: 80 * 60_000,
    solidFoodCount: 6,
    medicationCount: 2,
    temperatureCount: 1,
    ...partial,
  }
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

let rendered: RenderResult | null = null

async function mountCard(rangeKey = '7d'): Promise<void> {
  rendered = render(
    <SummaryCard
      datasets={DATASETS}
      aggregate={aggregate()}
      rangeKey={rangeKey}
      rangeLabel="近 7 天"
      rangeStart={RANGE_START}
      rangeEnd={RANGE_END}
      now={NOW}
    />,
  )
  await flush()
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

function bodyButton(text: string): HTMLButtonElement {
  const btn = Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.includes(text))
  if (!btn) throw new Error(`未找到按钮：${text}`)
  return btn
}

beforeEach(() => {
  stubReducedMotion()
  babyState.activeBaby = BABY
  growths.length = 0
  growths.push({
    id: 1,
    babyId: 1,
    date: RANGE_START + 86400_000,
    weight: 6.2,
    createdAt: 0,
    updatedAt: 0,
  })
  buildRangeInsight.mockReturnValue({
    items: [
      { key: 'feed', tone: 'up', change: 12, currentDaily: 2.4, previousDaily: 2.1 },
      { key: 'milk', tone: 'steady', change: null, currentDaily: 100, previousDaily: 100 },
    ],
  })
  exportReportPng.mockReset()
  exportReportPng.mockResolvedValue(undefined)
  shareOrDownloadReport.mockReset()
  shareOrDownloadReport.mockResolvedValue('shared')
  toast.mockClear()
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('SummaryCard', () => {
  it('渲染区间副标题与全部汇总指标', async () => {
    await mountCard()
    const sub = document.body.querySelector('[class*="overview-sub"]')
    expect(sub?.textContent).toContain('7')
    expect(document.body.querySelectorAll('[class*="summary-item"]')).toHaveLength(10)
    const text = document.body.textContent ?? ''
    expect(text).toContain(t('stats.summary.totalMilk'))
    expect(text).toContain(t('stats.summary.sleepMs'))
    expect(text).toContain(t('stats.summary.temperature'))
    expect(text).toContain(t('common.records', { n: 1 }))
  })

  it('区间小结按 tone 展示，文案带变化百分比', async () => {
    await mountCard()
    const items = Array.from(document.body.querySelectorAll('[class*="insight-item"]'))
    expect(items).toHaveLength(2)
    expect(items[0]!.className).toContain('up')
    expect(items[0]!.textContent).toContain(t('stats.insights.feed.up', { percent: 12 }))
    expect(items[1]!.className).toContain('steady')
    expect(items[1]!.textContent).toContain(t('stats.insights.milk.steady'))
  })

  it('「全部」区间不展示区间小结', async () => {
    await mountCard('all')
    expect(document.body.querySelectorAll('[class*="insight-item"]')).toHaveLength(0)
    expect(buildRangeInsight).not.toHaveBeenCalled()
  })

  it('导出报告携带标题、区间与 6 项指标', async () => {
    await mountCard()
    click(bodyButton(t('stats.exportReport')))
    await flush()
    expect(exportReportPng).toHaveBeenCalledTimes(1)
    const [data, filename] = exportReportPng.mock.calls[0]!
    expect(data.title).toBe(t('stats.report.title'))
    expect(String(data.rangeLine)).toContain('近 7 天')
    expect((data.metrics as unknown[]).length).toBe(6)
    expect(filename).toMatch(/^babysitter-report-\d{4}-\d{2}-\d{2}\.png$/)
    expect(toast).toHaveBeenCalledWith(t('stats.report.exported'), 'success', { duration: 4000 })
  })

  it('分享报告成功后提示分享', async () => {
    await mountCard()
    click(bodyButton(t('stats.shareReport')))
    await flush()
    expect(shareOrDownloadReport).toHaveBeenCalledTimes(1)
    expect(toast).toHaveBeenCalledWith(t('stats.report.shared'), 'success', { duration: 4000 })
  })
})
