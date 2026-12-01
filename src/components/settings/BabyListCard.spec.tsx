/**
 * 宝宝管理卡片：列表渲染、切换当前宝宝与删除确认。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import type { Baby } from '@/types'
import { click, flush, render, type RenderResult } from '@/test/render'
import BabyListCard from './BabyListCard'

const { babyState, clearBabyData, deleteBaby, addBaby, updateBaby } = vi.hoisted(() => ({
  babyState: {
    babies: [] as Baby[],
    activeBabyId: null as number | null,
    setActiveBabyId: vi.fn(),
  },
  clearBabyData: vi.fn(async () => {}),
  deleteBaby: vi.fn(async () => {}),
  addBaby: vi.fn(async () => 1),
  updateBaby: vi.fn(async () => {}),
}))

vi.mock('@/stores/baby', () => ({
  useBabies: () => ({
    ...babyState,
    addBaby,
    updateBaby,
  }),
}))
vi.mock('@/db', () => ({ clearBabyData, db: { babies: { delete: deleteBaby } } }))

const t = (key: string, params?: Record<string, unknown>) => i18n.t(key, params ?? {})

const BABIES: Baby[] = [
  {
    id: 1,
    name: '小糯米',
    gender: 'girl',
    birthDate: '2026-01-01',
    avatar: '👶',
    avatarColor: '#F2A28C',
    createdAt: 0,
  },
  {
    id: 2,
    name: '小豆',
    gender: 'boy',
    birthDate: '2026-02-01',
    avatar: '🐭',
    avatarColor: '#8FB8D8',
    createdAt: 1,
  },
]

let rendered: RenderResult | null = null

async function mountCard(): Promise<void> {
  rendered = render(<BabyListCard />)
  await flush()
}

function bodyButton(text: string): HTMLButtonElement {
  const btn = Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.includes(text))
  if (!btn) throw new Error(`未找到按钮：${text}`)
  return btn as HTMLButtonElement
}

beforeEach(() => {
  babyState.babies = structuredClone(BABIES)
  babyState.activeBabyId = 1
  babyState.setActiveBabyId.mockClear()
  clearBabyData.mockClear()
  deleteBaby.mockClear()
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('BabyListCard', () => {
  it('渲染宝宝列表并标记当前宝宝', async () => {
    await mountCard()
    const text = document.body.textContent ?? ''
    expect(text).toContain('小糯米')
    expect(text).toContain('小豆')
    expect(text).toContain(t('common.current'))
    expect(document.body.querySelectorAll('[class*="baby-item"]')).toHaveLength(2)
  })

  it('点击宝宝切换当前宝宝', async () => {
    await mountCard()
    const items = document.body.querySelectorAll<HTMLElement>('[class*="baby-item"]')
    click(items[1]!)
    await flush()
    expect(babyState.setActiveBabyId).toHaveBeenCalledWith(2)
  })

  it('删除宝宝需二次确认', async () => {
    await mountCard()
    click(bodyButton('🗑️'))
    await flush()
    expect(deleteBaby).not.toHaveBeenCalled()

    click(bodyButton(t('log.confirmDelete')))
    await flush()
    expect(clearBabyData).toHaveBeenCalledWith(1)
    expect(deleteBaby).toHaveBeenCalledWith(1)
  })
})
