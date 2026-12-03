/**
 * 提醒开关行：标题 / 说明、开关状态与点击事件。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flush, render, type RenderResult } from '@/test/render'
import ReminderToggle, { type ReminderToggleProps } from './ReminderToggle'

let rendered: RenderResult | null = null

async function mountToggle(overrides: Partial<ReminderToggleProps> = {}): Promise<void> {
  rendered = render(
    <ReminderToggle
      title="喂养提醒"
      sub="超过间隔时提醒"
      enabled={false}
      onToggle={() => {}}
      {...overrides}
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

describe('ReminderToggle', () => {
  it('渲染标题与说明', async () => {
    await mountToggle()
    expect(document.body.textContent).toContain('喂养提醒')
    expect(document.body.textContent).toContain('超过间隔时提醒')
  })

  it('开启时附加 on 类并反映 aria-checked', async () => {
    await mountToggle({ enabled: true })
    const sw = document.body.querySelector<HTMLButtonElement>('[role="switch"]')!
    expect(sw.className).toContain('on')
    expect(sw.getAttribute('aria-checked')).toBe('true')
  })

  it('关闭时不带 on 类且 aria-checked 为 false', async () => {
    await mountToggle()
    const sw = document.body.querySelector<HTMLButtonElement>('[role="switch"]')!
    expect(sw.className).not.toContain('on')
    expect(sw.getAttribute('aria-checked')).toBe('false')
  })

  it('点击开关触发 onToggle', async () => {
    const onToggle = vi.fn()
    await mountToggle({ onToggle })
    document.body.querySelector<HTMLButtonElement>('[role="switch"]')!.click()
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})
