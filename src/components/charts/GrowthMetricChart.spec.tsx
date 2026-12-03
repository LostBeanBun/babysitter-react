/**
 * 单个成长指标卡：有数据渲染曲线与 WHO 说明按钮，无数据按是否存在其它指标切换空态。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import GrowthMetricChart from './GrowthMetricChart'

vi.mock('./ChartCard', () => ({
  default: ({
    title,
    subtitle,
    titleAction,
  }: {
    title: string
    subtitle?: string
    titleAction?: React.ReactNode
  }) => (
    <div className="chart-card-stub">
      <span className="stub-title">{title}</span>
      <span className="stub-subtitle">{subtitle}</span>
      {titleAction}
    </div>
  ),
}))

const t = (key: string) => i18n.t(key)

const OPTION = { series: [] }
const SUBTITLE = '小糯米 · 最新 8.9kg ≈ P60'
const EMPTY_SUBTITLE = '暂无身高记录'

let rendered: RenderResult | null = null
let onShowInfo: ReturnType<typeof vi.fn<() => void>>

async function mountChart(props: Record<string, unknown> = {}): Promise<void> {
  onShowInfo = vi.fn<() => void>()
  rendered = render(
    <GrowthMetricChart
      title="体重曲线"
      subtitle={SUBTITLE}
      hasData
      option={OPTION}
      emptyOption={OPTION}
      onShowInfo={onShowInfo}
      {...props}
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

describe('GrowthMetricChart', () => {
  it('有数据时渲染标题、副标题与 WHO 说明按钮', async () => {
    await mountChart()
    expect(document.body.textContent).toContain('体重曲线')
    expect(document.body.textContent).toContain(SUBTITLE)
    const btn = document.body.querySelector<HTMLButtonElement>('button[class*="growth-info-btn"]')!
    expect(btn.getAttribute('aria-label')).toBe(t('stats.whoInfoTitle'))
    expect(btn.textContent).toBe('?')
  })

  it('点击说明按钮触发 onShowInfo', async () => {
    await mountChart()
    document.body.querySelector<HTMLButtonElement>('button[class*="growth-info-btn"]')!.click()
    await flush()
    expect(onShowInfo).toHaveBeenCalledTimes(1)
  })

  it('无该指标记录但其它指标有数据时渲染空态卡片且不带说明按钮', async () => {
    await mountChart({ hasData: false, emptySubtitle: EMPTY_SUBTITLE })
    expect(document.body.textContent).toContain('体重曲线')
    expect(document.body.textContent).toContain(EMPTY_SUBTITLE)
    expect(document.body.querySelector('button.growth-info-btn')).toBeNull()
  })

  it('三个指标都没有数据时不单独渲染（父级负责整体空态）', async () => {
    await mountChart({ hasData: false, emptySubtitle: '' })
    expect(document.body.querySelector('.chart-card-stub')).toBeNull()
  })
})
