/**
 * 奶睡一键弹窗：字段联动、校验错误、提交组合记录与关闭。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import i18n from '@/i18n'
import { flush, render, submit, typeInto, type RenderResult } from '@/test/render'
import SleepFeedModal from './SleepFeedModal'

const { feedingAdd, sleepAdd, timerReset } = vi.hoisted(() => ({
  feedingAdd: vi.fn(),
  sleepAdd: vi.fn(),
  timerReset: vi.fn(),
}))

vi.mock('@/db', () => ({
  db: { feedings: { add: feedingAdd }, sleeps: { add: sleepAdd } },
}))
vi.mock('@/stores/baby', () => ({ useBabies: () => ({ activeBabyId: 1 }) }))
vi.mock('@/hooks/useActiveTimer', () => ({ useActiveTimer: () => ({ reset: timerReset }) }))

const t = (key: string) => i18n.t(key)

let rendered: RenderResult | null = null

async function mountModal(show = true, onClose: () => void = () => {}): Promise<void> {
  rendered = render(<SleepFeedModal show={show} onClose={onClose} />)
  await flush()
}

function setSelect(value: string): void {
  const el = document.body.querySelector<HTMLSelectElement>('select')!
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set
  act(() => {
    setter?.call(el, value)
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

beforeEach(() => {
  document.body.innerHTML = ''
  feedingAdd.mockReset().mockResolvedValue(undefined)
  sleepAdd.mockReset().mockResolvedValue(undefined)
  timerReset.mockReset()
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('SleepFeedModal', () => {
  it('show=false 时不展示表单', async () => {
    await mountModal(false)
    expect(document.body.textContent).not.toContain(t('dashboard.sleepFeedTitle'))
  })

  it('选择瓶喂后展示奶量输入', async () => {
    await mountModal()
    expect(document.body.querySelector('input[type="number"]')).toBeNull()
    setSelect('bottle_formula')
    expect(document.body.querySelector('input[type="number"]')).not.toBeNull()
  })

  it('奶量非法时提示且不写入记录', async () => {
    await mountModal()
    setSelect('bottle_formula')
    typeInto(document.body.querySelector<HTMLInputElement>('input[type="number"]')!, '-5')
    submit(document.body.querySelector('form')!)
    await flush()
    expect(document.body.textContent).toContain(t('dashboard.invalidAmount'))
    expect(feedingAdd).not.toHaveBeenCalled()
    expect(sleepAdd).not.toHaveBeenCalled()
  })

  it('提交后写入喂养 + 小睡并关闭', async () => {
    const onClose = vi.fn()
    await mountModal(true, onClose)
    setSelect('bottle_formula')
    typeInto(document.body.querySelector<HTMLInputElement>('input[type="number"]')!, '120')
    submit(document.body.querySelector('form')!)
    await flush()
    expect(feedingAdd).toHaveBeenCalledWith(
      expect.objectContaining({ babyId: 1, type: 'bottle_formula', amount: 120, side: undefined }),
    )
    expect(sleepAdd).toHaveBeenCalledWith(expect.objectContaining({ babyId: 1, type: 'nap' }))
    expect(timerReset).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('取消时重置计时并关闭', async () => {
    const onClose = vi.fn()
    await mountModal(true, onClose)
    const cancel = Array.from(document.body.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === t('common.cancel'),
    )!
    cancel.click()
    expect(timerReset).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
