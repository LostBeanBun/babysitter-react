/**
 * 生长结论卡：按传入结论渲染标签、数值、百分位与区间文案。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import GrowthConclusionCard, { type GrowthConclusionItem } from './GrowthConclusionCard'

const t = (key: string) => i18n.t(key)

const ITEMS: GrowthConclusionItem[] = [
  { field: 'weight', labelKey: 'stats.babyWeight', value: 8.94, unit: 'kg', percentile: 60, band: 'normal' },
  { field: 'length', labelKey: 'stats.babyHeight', value: 71.2, unit: 'cm', percentile: 12, band: 'low' },
  { field: 'hc', labelKey: 'stats.babyHead', value: 45.67, unit: 'cm', percentile: 98, band: 'high' },
]

let rendered: RenderResult | null = null

async function mountCard(conclusions: GrowthConclusionItem[]): Promise<void> {
  rendered = render(<GrowthConclusionCard conclusions={conclusions} />)
  await flush()
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('GrowthConclusionCard', () => {
  it('无结论时不渲染卡片', async () => {
    await mountCard([])
    expect(document.body.querySelector('[class*="growth-conclusion"]')).toBeNull()
  })

  it('渲染标题、说明与三行结论', async () => {
    await mountCard(ITEMS)
    expect(document.body.textContent).toContain(t('stats.growthConclusionTitle'))
    expect(document.body.textContent).toContain(t('stats.growthConclusionNote'))
    const rows = Array.from(document.body.querySelectorAll('[class*="gc-row"]'))
    expect(rows).toHaveLength(3)
    expect(rows[0]!.textContent).toContain(t('stats.babyWeight'))
    expect(rows[0]!.textContent).toContain('8.9kg')
    expect(rows[0]!.textContent).toContain('P60')
    expect(rows[0]!.textContent).toContain(t('stats.bands.normal'))
  })

  it('按区间附加 low / high 色调类名', async () => {
    await mountCard(ITEMS)
    const bands = Array.from(document.body.querySelectorAll<HTMLElement>('[class*="gc-band"]'))
    expect(bands[0]!.className).toContain('normal')
    expect(bands[1]!.className).toContain('low')
    expect(bands[2]!.className).toContain('high')
  })
})
