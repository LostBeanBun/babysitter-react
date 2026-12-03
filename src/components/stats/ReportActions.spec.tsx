/**
 * 儿保报告操作：导出按钮、分享按钮与导出数据来源。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import type { RangeAggregate } from '@/services/stats'
import type { Baby, GrowthRecord } from '@/types'
import ReportActions from './ReportActions'

const { exportReportPng, toast, babyState, growths } = vi.hoisted(() => ({
  exportReportPng: vi.fn(async (_data: Record<string, unknown>, _filename: string) => {}),
  toast: vi.fn(),
  babyState: { activeBabyId: 1 as number | null, activeBaby: null as Baby | null },
  growths: [] as GrowthRecord[],
}))

vi.mock('@/services/report', () => ({ exportReportPng, buildReportBlob: vi.fn(async () => new Blob()) }))
vi.mock('@/services/reportShare', () => ({
  canShareReportPng: () => true,
  shareOrDownloadReport: vi.fn(async () => 'shared' as const),
}))
vi.mock('@/stores/baby', () => ({ useBabies: () => babyState }))
vi.mock('@/hooks/useRecordsLive', () => ({
  useRecordsLive: (table: string) => (table === 'growths' ? growths : []),
}))
vi.mock('@/stores/toast', () => ({ toast }))

const t = (key: string) => i18n.t(key)

const NOW = new Date(2026, 0, 8, 12, 0).getTime()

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

let rendered: RenderResult | null = null

async function mountActions(): Promise<void> {
  rendered = render(
    <ReportActions
      aggregate={aggregate()}
      rangeLabel="近 7 天"
      rangeStart={new Date(2026, 0, 1).getTime()}
      rangeEnd={new Date(2026, 0, 8).getTime()}
      now={NOW}
    />,
  )
  await flush()
}

beforeEach(() => {
  exportReportPng.mockClear()
  toast.mockClear()
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('ReportActions', () => {
  it('渲染导出与分享按钮', async () => {
    await mountActions()
    expect(document.body.textContent).toContain(t('stats.exportReport'))
    expect(document.body.textContent).toContain(t('stats.shareReport'))
  })

  it('导出报告携带标题、区间与 6 项指标', async () => {
    babyState.activeBaby = {
      id: 1,
      name: '小糯米',
      gender: 'girl',
      birthDate: '2025-11-01',
      avatar: '👶',
      avatarColor: '#F2A28C',
      createdAt: 0,
    }
    await mountActions()
    const btn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(t('stats.exportReport')),
    )!
    btn.click()
    await flush()
    expect(exportReportPng).toHaveBeenCalledTimes(1)
    const data = exportReportPng.mock.calls[0][0] as Record<string, unknown>
    expect(data.title).toBe(t('stats.report.title'))
    expect((data.metrics as unknown[]).length).toBe(6)
    expect(data.rangeLine).toContain('近 7 天')
    expect(toast).toHaveBeenCalledWith(t('stats.report.exported'), 'success', { duration: 4000 })
  })
})
