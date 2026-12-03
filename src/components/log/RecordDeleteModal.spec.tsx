/**
 * 记录删除确认弹窗：预览内容、取消 / 确认事件、时间标签回退。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import { formatTime } from '@/utils/format'
import type { TimelineEntry } from '@/services/timeline'
import RecordDeleteModal from './RecordDeleteModal'

const t = (key: string) => i18n.t(key)

const ENTRY: TimelineEntry = {
  id: 7,
  kind: 'feeding',
  time: new Date(2026, 0, 2, 9, 5).getTime(),
  icon: '🍼',
  color: '#F2A28C',
  kindColor: '#F2A28C',
  title: '配方奶 120ml',
  detail: '瓶喂 · 120ml',
  raw: { id: 7 } as never,
}

let rendered: RenderResult | null = null

async function mountModal(
  entry: TimelineEntry | null,
  handlers: { close?: () => void; confirm?: () => void } = {},
): Promise<void> {
  rendered = render(
    <RecordDeleteModal
      entry={entry}
      onClose={handlers.close ?? (() => {})}
      onConfirm={handlers.confirm ?? (() => {})}
    />,
  )
  await flush()
}

function buttonByText(text: string): HTMLButtonElement | undefined {
  return Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.textContent?.trim() === text,
  )
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('RecordDeleteModal', () => {
  it('entry 为 null 时不展示内容', async () => {
    await mountModal(null)
    expect(document.body.textContent).not.toContain(t('log.deleteSimple'))
    expect(document.body.querySelector('[class*="confirm-record"]')).toBeNull()
  })

  it('展示记录图标、标题、详情与时间', async () => {
    await mountModal(ENTRY)
    expect(document.body.textContent).toContain(t('common.deleteRecord'))
    expect(document.body.textContent).toContain(t('log.deleteSimple'))
    const icon = document.body.querySelector<HTMLElement>('[class*="confirm-record-icon"]')
    expect(icon?.textContent).toBe('🍼')
    expect(icon?.style.background).toContain('242, 162, 140')
    expect(document.body.querySelector('[class*="confirm-record-title"]')?.textContent).toBe(
      '配方奶 120ml',
    )
    expect(document.body.querySelector('[class*="confirm-record-detail"]')?.textContent).toBe(
      '瓶喂 · 120ml',
    )
    expect(document.body.querySelector('[class*="confirm-record-time"]')?.textContent).toBe(
      formatTime(ENTRY.time),
    )
  })

  it('优先使用自定义 timeLabel', async () => {
    await mountModal({ ...ENTRY, timeLabel: '2026-01-02' })
    expect(document.body.querySelector('[class*="confirm-record-time"]')?.textContent).toBe(
      '2026-01-02',
    )
  })

  it('取消与确认分别发出事件', async () => {
    const close = vi.fn()
    const confirm = vi.fn()
    await mountModal(ENTRY, { close, confirm })
    buttonByText(t('common.cancel'))!.click()
    expect(close).toHaveBeenCalledTimes(1)
    buttonByText(t('log.confirmDelete'))!.click()
    expect(confirm).toHaveBeenCalledTimes(1)
  })
})
