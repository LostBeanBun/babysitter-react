/**
 * 月报月份切换：标签、上一月 / 下一月 / 回到本月与当月禁用。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import MonthSwitcher from './MonthSwitcher'

const t = (key: string) => i18n.t(key)

let rendered: RenderResult | null = null

async function mountSwitcher(
  isCurrentMonth: boolean,
  handlers: { prev?: () => void; next?: () => void; back?: () => void } = {},
): Promise<void> {
  rendered = render(
    <MonthSwitcher
      monthLabel="2026年12月"
      isCurrentMonth={isCurrentMonth}
      onPrev={handlers.prev ?? (() => {})}
      onNext={handlers.next ?? (() => {})}
      onBack={handlers.back ?? (() => {})}
    />,
  )
  await flush()
}

function nav(label: string): HTMLButtonElement {
  return document.body.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('MonthSwitcher', () => {
  it('展示月份标签，当月时禁用下一月且不显示回到本月', async () => {
    await mountSwitcher(true)
    expect(document.body.textContent).toContain('2026年12月')
    expect(nav(t('stats.monthly.nextMonth')).disabled).toBe(true)
    expect(document.body.textContent).not.toContain(t('stats.monthly.backToCurrent'))
  })

  it('上一月 / 下一月分别触发回调', async () => {
    const prev = vi.fn()
    const next = vi.fn()
    await mountSwitcher(false, { prev, next })
    nav(t('stats.monthly.prevMonth')).click()
    nav(t('stats.monthly.nextMonth')).click()
    expect(prev).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('非当月展示回到本月并触发 back', async () => {
    const back = vi.fn()
    await mountSwitcher(false, { back })
    const btn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === t('stats.monthly.backToCurrent'),
    )!
    btn.click()
    expect(back).toHaveBeenCalledTimes(1)
  })
})
