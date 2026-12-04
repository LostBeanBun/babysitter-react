/**
 * 首页快捷记录：固定顺序的记录按钮、图标与奶睡一键入口。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import { KIND_META } from '@/constants'
import type { RecordKind } from '@/types'
import QuickActions from './QuickActions'

const t = (key: string) => i18n.t(key)

const QUICK: RecordKind[] = [
  'pumping',
  'growth',
  'solidFood',
  'medication',
  'vaccination',
  'temperature',
  'milestone',
]

let rendered: RenderResult | null = null

async function mountActions(onAdd = vi.fn(), onSleepFeed = vi.fn()): Promise<void> {
  rendered = render(<QuickActions onAdd={onAdd} onSleepFeed={onSleepFeed} />)
  await flush()
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('QuickActions', () => {
  it('按固定顺序渲染记录按钮与图标', async () => {
    await mountActions()
    const buttons = Array.from(document.body.querySelectorAll('[class*="quick-btn"]'))
    expect(buttons).toHaveLength(QUICK.length)
    buttons.forEach((btn, i) => {
      const kind = QUICK[i]!
      expect(btn.textContent).toContain(t(KIND_META[kind].labelKey))
      expect(btn.textContent).toContain(KIND_META[kind].icon)
    })
    expect(document.body.querySelector('[class*="pump"]')).not.toBeNull()
  })

  it('点击每个按钮派发对应记录类型', async () => {
    const onAdd = vi.fn()
    await mountActions(onAdd)
    const buttons = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('[class*="quick-btn"]'),
    )
    buttons.forEach((btn) => btn.click())
    expect(onAdd.mock.calls.map((c) => c[0])).toEqual(QUICK)
  })

  it('奶睡一键派发 onSleepFeed', async () => {
    const onSleepFeed = vi.fn()
    await mountActions(vi.fn(), onSleepFeed)
    const btn = document.body.querySelector<HTMLButtonElement>('[class*="sleep-feed-btn"]')!
    expect(btn.textContent).toContain(t('dashboard.sleepFeedButton'))
    btn.click()
    expect(onSleepFeed).toHaveBeenCalledTimes(1)
  })
})
