/**
 * 时间轴单条：内容、时间回退、状态类与编辑 / 删除事件。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import { formatTime } from '@/utils/format'
import type { TimelineEntry } from '@/services/timeline'
import TimelineItem, { type TimelineItemProps } from './TimelineItem'

const t = (key: string) => i18n.t(key)

const ENTRY: TimelineEntry = {
  id: 3,
  kind: 'feeding',
  time: new Date(2026, 0, 2, 9, 5).getTime(),
  icon: '🍼',
  color: '#E8906C',
  kindColor: '#8FB9D8',
  title: '配方奶',
  detail: '120 ml',
  raw: { id: 3 } as never,
}

let rendered: RenderResult | null = null

async function mountItem(overrides: Partial<TimelineItemProps> = {}): Promise<void> {
  rendered = render(<TimelineItem entry={ENTRY} {...overrides} />)
  await flush()
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('TimelineItem', () => {
  it('渲染标题、详情与时间（无 timeLabel 时格式化）', async () => {
    await mountItem()
    expect(document.body.textContent).toContain('配方奶')
    expect(document.body.textContent).toContain('120 ml')
    expect(document.body.querySelector('[class*="tl-time"]')?.textContent).toBe(
      formatTime(ENTRY.time),
    )
    expect(document.body.querySelector('[class*="tl-delete"]')?.getAttribute('aria-label')).toBe(
      t('timeline.deleted'),
    )
  })

  it('优先使用 timeLabel', async () => {
    await mountItem({ entry: { ...ENTRY, timeLabel: '1/2' } })
    expect(document.body.querySelector('[class*="tl-time"]')?.textContent).toBe('1/2')
  })

  it('扁平与时间轴两种图标样式', async () => {
    await mountItem()
    let icon = document.body.querySelector<HTMLElement>('[class*="tl-icon"]')!
    expect(icon.style.background).toContain('232, 144, 108')
    rendered!.unmount()
    rendered = null
    await mountItem({ timeline: true })
    icon = document.body.querySelector<HTMLElement>('[class*="tl-icon"]')!
    expect(icon.className).toContain('tl-timeline-node')
    expect(icon.style.color).toContain('rgb(143, 185, 216)')
  })

  it('deleting / saved / selected 附加类名与 aria-current', async () => {
    await mountItem({ deleting: true, saved: true, selected: true })
    const item = document.body.querySelector<HTMLElement>('[class*="tl-item"]')!
    expect(item.className).toContain('tl-deleting')
    expect(item.className).toContain('tl-saved')
    expect(item.className).toContain('tl-selected')
    expect(item.getAttribute('aria-current')).toBe('true')
  })

  it('点击条目触发 onEdit，点击删除触发 onDelete 且不冒泡', async () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    await mountItem({ onEdit, onDelete })
    document.body.querySelector<HTMLElement>('[class*="tl-item"]')!.click()
    expect(onEdit).toHaveBeenCalledTimes(1)
    document.body.querySelector<HTMLElement>('[class*="tl-delete"]')!.click()
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onEdit).toHaveBeenCalledTimes(1)
  })
})
