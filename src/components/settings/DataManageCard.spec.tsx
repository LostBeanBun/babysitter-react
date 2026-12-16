/**
 * 数据管理卡片：记录计数、当前宝宝 CSV 禁用态与清空数据流程。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import i18n from '@/i18n'
import { click, flush, render, type RenderResult } from '@/test/render'
import DataManageCard from './DataManageCard'

const {
  countAllRecords,
  clearAllData,
  getStorageStatus,
  requestPersistentStorage,
  toastMock,
  setActiveBabyId,
} = vi.hoisted(() => ({
  countAllRecords: vi.fn(async () => ({
    feedings: 12,
    diapers: 5,
    pumpings: 2,
    sleeps: 3,
    growths: 1,
    solidFoods: 0,
    medications: 0,
    vaccinations: 0,
    temperatures: 0,
    milestones: 0,
  })),
  clearAllData: vi.fn(async () => {}),
  getStorageStatus: vi.fn(async () => ({
    supported: true,
    persisted: true,
    usage: 50 * 1024 * 1024 as number | null,
    quota: 100 * 1024 * 1024 as number | null,
  })),
  requestPersistentStorage: vi.fn(async () => true),
  toastMock: vi.fn(),
  setActiveBabyId: vi.fn(),
}))

vi.mock('@/db', () => ({ countAllRecords, clearAllData, DB_VERSION: 4 }))
vi.mock('@/services/backup', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/backup')>()),
  getStorageStatus,
  requestPersistentStorage,
}))
vi.mock('@/stores/toast', () => ({ toast: toastMock }))
vi.mock('@/stores/baby', () => ({ useBabies: () => ({ setActiveBabyId }) }))

const t = (key: string, params?: Record<string, unknown>) => i18n.t(key, params ?? {})

let rendered: RenderResult | null = null

async function mountCard(activeBaby: { id: number; name: string } | null): Promise<void> {
  rendered = render(<DataManageCard activeBaby={activeBaby as never} />)
  await flush()
}

function bodyButton(text: string): HTMLButtonElement {
  const btn = Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.includes(text))
  if (!btn) throw new Error(`未找到按钮：${text}`)
  return btn as HTMLButtonElement
}

function selectBackupFile(file: File) {
  const input = document.body.querySelectorAll<HTMLInputElement>('input[type="file"]')[0]!
  Object.defineProperty(input, 'files', { configurable: true, value: [file] })
  act(() => {
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

beforeEach(() => {
  countAllRecords.mockClear()
  clearAllData.mockClear()
  getStorageStatus.mockReset()
  getStorageStatus.mockResolvedValue({
    supported: true,
    persisted: true,
    usage: 50 * 1024 * 1024,
    quota: 100 * 1024 * 1024,
  })
  requestPersistentStorage.mockReset()
  requestPersistentStorage.mockResolvedValue(true)
  toastMock.mockReset()
  setActiveBabyId.mockClear()
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('DataManageCard', () => {
  it('挂载后展示各类型记录计数', async () => {
    await mountCard(null)
    expect(countAllRecords).toHaveBeenCalledTimes(1)
    const text = document.body.textContent ?? ''
    expect(text).toContain(`${t('log.filters.feeding')} ${t('common.records', { n: 12 })}`)
    expect(text).toContain(`${t('log.filters.diaper')} ${t('common.records', { n: 5 })}`)
    expect(text).toContain(`${t('log.filters.growth')} ${t('common.records', { n: 1 })}`)
  })

  it('没有当前宝宝时导出按钮禁用并提示暂无宝宝', async () => {
    await mountCard(null)
    const btn = bodyButton(t('common.noBaby'))
    expect(btn.disabled).toBe(true)
  })

  it('展示本地存储用量与持久化状态', async () => {
    await mountCard(null)
    const text = document.body.textContent ?? ''
    expect(text).toContain(t('settings.storageTitle'))
    expect(text).toContain(t('settings.storageUsage', { used: '50 MB', quota: '100 MB' }))
    expect(text).toContain(t('settings.storagePersisted'))
  })

  it('未持久化时点击开启申请并刷新状态', async () => {
    getStorageStatus.mockResolvedValueOnce({
      supported: true,
      persisted: false,
      usage: 1024,
      quota: 2048,
    })
    await mountCard(null)
    click(bodyButton(t('settings.storagePersist')))
    await flush()

    expect(requestPersistentStorage).toHaveBeenCalledTimes(1)
    expect(toastMock).toHaveBeenCalledWith(t('settings.storagePersistSuccess'), 'success', { duration: 3000 })
    expect(getStorageStatus).toHaveBeenCalledTimes(2)
  })

  it('申请持久化失败时给出提示', async () => {
    getStorageStatus.mockResolvedValueOnce({
      supported: true,
      persisted: false,
      usage: null,
      quota: null,
    })
    requestPersistentStorage.mockResolvedValueOnce(false)
    await mountCard(null)
    click(bodyButton(t('settings.storagePersist')))
    await flush()

    expect(toastMock).toHaveBeenCalledWith(t('settings.storagePersistFailed'), 'error', { duration: 5000 })
  })

  it('选择合法备份后展示宝宝数、记录数与导出时间', async () => {
    await mountCard(null)
    const backup = {
      meta: { app: 'babysitter', version: 4, exportedAt: '2026-12-15T12:34:56.000Z' },
      babies: [{ id: 1, name: '小糯米', avatarColor: '#fff', createdAt: 1 }],
      feedings: [{ id: 1, babyId: 1, type: 'breast', startTime: 1, createdAt: 1, updatedAt: 1 }],
      diapers: [],
      pumpings: [],
      sleeps: [],
    }
    selectBackupFile(new File([JSON.stringify(backup)], 'backup.json', { type: 'application/json' }))
    await flush()

    const text = document.body.textContent ?? ''
    expect(text).toContain(t('settings.backupPreview', { babies: 1, records: 1 }))
    expect(text).toContain(t('settings.backupExportedAt', { date: '2026-12-15' }))
  })

  it('选择非法备份时当场提示且不打开确认弹窗', async () => {
    await mountCard(null)
    selectBackupFile(new File(['not json'], 'bad.json', { type: 'application/json' }))
    await flush()

    expect(toastMock).toHaveBeenCalledWith(t('settings.restoreInvalid'), 'error', { duration: 5000 })
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
  })

  it('清空数据需二次确认，确认后清空并重置当前宝宝', async () => {
    await mountCard({ id: 1, name: '小糯米' })
    click(bodyButton(t('settings.clearAll')))
    await flush()

    expect(clearAllData).not.toHaveBeenCalled()

    click(bodyButton(t('settings.confirmClear')))
    await flush()
    expect(clearAllData).toHaveBeenCalledTimes(1)
    expect(setActiveBabyId).toHaveBeenCalledWith(null)
  })
})
