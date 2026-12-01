/**
 * 宝宝资料弹窗：新增/编辑回填、必填校验与保存载荷。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { BABY_AVATARS } from '@/constants'
import type { Baby } from '@/types'
import { click, flush, query, render, submit, typeInto, type RenderResult } from '@/test/render'
import BabyEditModal from './BabyEditModal'

const { addBaby, updateBaby } = vi.hoisted(() => ({
  addBaby: vi.fn(async () => 1),
  updateBaby: vi.fn(async () => 1),
}))

vi.mock('@/db', () => ({ db: { babies: { update: updateBaby } } }))
vi.mock('@/stores/baby', () => ({ useBabies: () => ({ addBaby }) }))

const t = (key: string) => i18n.t(key)

const BABY: Baby = {
  id: 3,
  name: '小豆',
  gender: 'girl',
  birthDate: '2026-01-01',
  avatar: '👶',
  avatarColor: '#F2A28C',
  createdAt: new Date('2026-01-01T00:00:00').getTime(),
}

let rendered: RenderResult | null = null

async function mountModal(ui: Parameters<typeof render>[0]): Promise<RenderResult> {
  rendered = render(ui)
  await flush()
  return rendered
}

function bodyEl<T extends HTMLElement>(selector: string): T {
  return query(document.body, selector) as T
}

function buttonByText(text: string): HTMLElement {
  const el = Array.from(document.body.querySelectorAll('button')).find(
    (b) => (b.textContent ?? '').trim() === text,
  )
  if (!el) throw new Error(`未找到按钮：${text}`)
  return el
}

async function fill(el: HTMLInputElement, value: string): Promise<void> {
  typeInto(el, value)
  await flush()
}

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

beforeEach(() => {
  addBaby.mockClear()
  updateBaby.mockClear()
})

describe('BabyEditModal', () => {
  it('名称为空 → 提示必填且不保存', async () => {
    await mountModal(<BabyEditModal show mode="add" onClose={() => {}} />)
    submit(query(document.body, 'form'))
    await flush()

    expect(document.body.textContent).toContain(t('settings.needName'))
    expect(addBaby).not.toHaveBeenCalled()
  })

  it('缺出生日期 → 提示必填', async () => {
    await mountModal(<BabyEditModal show mode="add" onClose={() => {}} />)
    await fill(bodyEl<HTMLInputElement>('input[type="text"]'), '小豆')
    submit(query(document.body, 'form'))
    await flush()

    expect(document.body.textContent).toContain(t('settings.needBirthDate'))
    expect(addBaby).not.toHaveBeenCalled()
  })

  it('新增时未选性别 → 提示必填', async () => {
    await mountModal(<BabyEditModal show mode="add" onClose={() => {}} />)
    await fill(bodyEl<HTMLInputElement>('input[type="text"]'), '小豆')
    await fill(bodyEl<HTMLInputElement>('input[type="date"]'), '2026-01-01')
    submit(query(document.body, 'form'))
    await flush()

    expect(document.body.textContent).toContain(t('settings.needGender'))
    expect(addBaby).not.toHaveBeenCalled()
  })

  it('新增填写完整 → addBaby 载荷正确并关闭弹窗', async () => {
    const onClose = vi.fn()
    await mountModal(<BabyEditModal show mode="add" onClose={onClose} />)
    await fill(bodyEl<HTMLInputElement>('input[type="text"]'), '小豆')
    await fill(bodyEl<HTMLInputElement>('input[type="date"]'), '2026-01-01')
    const radios = document.body.querySelectorAll('[role="radio"]')
    click(radios[1]!)
    click(buttonByText(BABY_AVATARS[0]!))
    await flush()
    submit(query(document.body, 'form'))
    await flush()

    expect(addBaby).toHaveBeenCalledWith('小豆', 'girl', '2026-01-01', undefined, undefined, BABY_AVATARS[0])
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('编辑打开时回填原资料，保存走 updateBaby', async () => {
    const onClose = vi.fn()
    const { rerender } = await mountModal(
      <BabyEditModal show={false} mode="edit" baby={BABY} onClose={onClose} />,
    )
    rerender(<BabyEditModal show mode="edit" baby={BABY} onClose={onClose} />)
    await flush()

    expect(bodyEl<HTMLInputElement>('input[type="text"]').value).toBe('小豆')
    expect(bodyEl<HTMLInputElement>('input[type="date"]').value).toBe('2026-01-01')

    submit(query(document.body, 'form'))
    await flush()

    expect(updateBaby).toHaveBeenCalledWith(
      3,
      expect.objectContaining({ name: '小豆', gender: 'girl', birthDate: '2026-01-01', avatar: '👶' }),
    )
    expect(addBaby).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
