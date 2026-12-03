/**
 * WHO 生长曲线说明弹窗：标题、五档百分位说明、范围提示与关闭事件。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import WhoInfoModal from './WhoInfoModal'

const t = (key: string) => i18n.t(key)

let rendered: RenderResult | null = null

async function mountModal(show = true, onClose: () => void = () => {}): Promise<void> {
  rendered = render(<WhoInfoModal show={show} onClose={onClose} />)
  await flush()
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('WhoInfoModal', () => {
  it('show=false 时不展示内容', async () => {
    await mountModal(false)
    expect(document.body.textContent).not.toContain(t('stats.whoIntro'))
  })

  it('展示标题、说明与五档百分位', async () => {
    await mountModal()
    expect(document.body.textContent).toContain(t('stats.whoInfoTitle'))
    expect(document.body.textContent).toContain(t('stats.whoIntro'))
    expect(document.body.textContent).toContain(t('stats.whoRange'))
    const rows = Array.from(document.body.querySelectorAll('[class*="who-list"] li'))
    expect(rows).toHaveLength(5)
    expect(rows.map((r) => r.querySelector('b')?.textContent)).toEqual([
      'P3',
      'P15',
      'P50',
      'P85',
      'P97',
    ])
    expect(rows[0]!.textContent).toContain(t('stats.whoP3'))
    expect(rows[4]!.textContent).toContain(t('stats.whoP97'))
  })

  it('Escape 关闭时触发 onClose', async () => {
    const onClose = vi.fn()
    await mountModal(true, onClose)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flush()
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
