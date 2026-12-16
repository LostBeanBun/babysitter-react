'use client'

/**
 * 设置页「数据管理」卡片：记录计数、JSON 备份 / 恢复、CSV 导入导出与清空数据。
 * 从 SettingsView 拆出，导出当前宝宝 CSV 需要父级传入 activeBaby。
 */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { countAllRecords, clearAllData } from '@/db'
import { exportBabyCsvs, exportAllBabiesCsv, importAllCsv } from '@/services/export'
import {
  exportJsonBackup,
  getLastBackupAt,
  getStorageStatus,
  importJsonBackup,
  isBackupRemindEnabled,
  parseBackup,
  requestPersistentStorage,
  setBackupRemindEnabled,
  summarizeBackup,
  type BackupSummary,
  type StorageStatus,
} from '@/services/backup'
import { formatBytes, formatDate } from '@/utils/format'
import { useBabies } from '@/stores/baby'
import { toast } from '@/stores/toast'
import ConfirmModal from '@/components/settings/ConfirmModal'
import ReminderToggle from '@/components/settings/ReminderToggle'
import type { Baby } from '@/types'
import s from './DataManageCard.module.css'

/** 记录计数清零值（清空数据后复位） */
const EMPTY_COUNTS = {
  feedings: 0,
  diapers: 0,
  pumpings: 0,
  sleeps: 0,
  growths: 0,
  solidFoods: 0,
  medications: 0,
  vaccinations: 0,
  temperatures: 0,
  milestones: 0,
}

export default function DataManageCard({ activeBaby }: { activeBaby: Baby | null }) {
  const { t } = useTranslation()
  const { setActiveBabyId } = useBabies()

  const [recordCounts, setRecordCounts] = useState({ ...EMPTY_COUNTS })
  const [exportSuccess, setExportSuccess] = useState(false)
  const [importBusy, setImportBusy] = useState(false)
  const importFileRef = useRef<HTMLInputElement | null>(null)
  const [clearAllConfirm, setClearAllConfirm] = useState(false)
  const [clearBusy, setClearBusy] = useState(false)

  // —— JSON 全量备份 / 恢复 ——
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(null)
  const [jsonBusy, setJsonBusy] = useState(false)
  /** 已选择并通过校验的备份文件 + 内容摘要（确认弹窗展示） */
  const [jsonImportPending, setJsonImportPending] = useState<{ file: File; summary: BackupSummary } | null>(
    null,
  )
  const jsonFileRef = useRef<HTMLInputElement | null>(null)
  /** 首页备份提醒开关（关闭后永久不再提示，可随时再打开） */
  const [backupRemindEnabled, setBackupRemindEnabledState] = useState(true)

  // —— 本地存储状态 ——
  const [storage, setStorage] = useState<StorageStatus | null>(null)
  const [storageBusy, setStorageBusy] = useState(false)

  async function refreshStorageStatus() {
    setStorage(await getStorageStatus())
  }

  useEffect(() => {
    let cancelled = false
    async function loadCounts() {
      const [counts, status] = await Promise.all([countAllRecords(), getStorageStatus()])
      if (!cancelled) {
        setRecordCounts(counts)
        setStorage(status)
      }
    }
    loadCounts()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 客户端 localStorage 初始化
    setLastBackupAt(getLastBackupAt())
    setBackupRemindEnabledState(isBackupRemindEnabled())
    return () => {
      cancelled = true
    }
  }, [])

  const storageUsageText = storage
    ? storage.supported
      ? t('settings.storageUsage', { used: formatBytes(storage.usage), quota: formatBytes(storage.quota) })
      : t('settings.storageUnsupported')
    : ''
  const storagePersistText = storage?.supported
    ? storage.persisted
      ? t('settings.storagePersisted')
      : t('settings.storageNotPersisted')
    : ''

  async function enablePersistentStorage() {
    if (storageBusy) return
    setStorageBusy(true)
    try {
      const ok = await requestPersistentStorage()
      toast(
        t(ok ? 'settings.storagePersistSuccess' : 'settings.storagePersistFailed'),
        ok ? 'success' : 'error',
        { duration: ok ? 3000 : 5000 },
      )
      await refreshStorageStatus()
    } finally {
      setStorageBusy(false)
    }
  }

  function toggleBackupRemind() {
    const next = !backupRemindEnabled
    setBackupRemindEnabledState(next)
    setBackupRemindEnabled(next)
  }

  function flashExportSuccess() {
    setExportSuccess(true)
    setTimeout(() => setExportSuccess(false), 3000)
  }

  async function handleExportBabyCsv() {
    if (!activeBaby) return
    await exportBabyCsvs(activeBaby)
    flashExportSuccess()
  }

  async function handleExportAllCsv() {
    await exportAllBabiesCsv()
    flashExportSuccess()
  }

  async function handleExportJson() {
    try {
      await exportJsonBackup()
      setLastBackupAt(getLastBackupAt())
      flashExportSuccess()
    } catch {
      toast(t('settings.backupFailed'))
    }
  }

  /** 选择备份文件后先校验并生成摘要；非法文件当场提示，不进入确认弹窗 */
  async function handleJsonFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const summary = summarizeBackup(parseBackup(await file.text()))
      setJsonImportPending({ file, summary })
    } catch (err) {
      toast(restoreErrorMessage(err), 'error', { duration: 5000 })
    }
  }

  /** 备份文件校验错误码 → 文案（服务层抛出的是错误码字符串） */
  function restoreErrorMessage(e: unknown): string {
    if (e === 'invalidJson') return t('settings.restoreInvalid')
    if (e === 'notBackup') return t('settings.restoreNotBackup')
    if (e === 'tooNew') return t('settings.restoreTooNew')
    return t('settings.restoreFailed')
  }

  /** 恢复确认文案：先展示备份内容，再说明覆盖与自动备份 */
  function restoreConfirmText(): string {
    const pending = jsonImportPending
    if (!pending) return t('settings.restoreConfirmText')
    const at = pending.summary.exportedAt ? new Date(pending.summary.exportedAt).getTime() : NaN
    const date = Number.isFinite(at) ? formatDate(at) : '—'
    return [
      t('settings.backupPreview', {
        babies: pending.summary.babies,
        records: pending.summary.records,
      }),
      t('settings.backupExportedAt', { date }),
      t('settings.restoreConfirmText'),
    ].join('\n')
  }

  async function confirmJsonImport() {
    const pending = jsonImportPending
    if (!pending) return
    setJsonBusy(true)
    try {
      const result = await importJsonBackup(pending.file)
      setLastBackupAt(getLastBackupAt())
      setRecordCounts(await countAllRecords())
      await refreshStorageStatus()
      setJsonImportPending(null)
      toast(t('settings.restoreSuccess', { babies: result.babies }), 'success', { duration: 5000 })
    } catch (e) {
      toast(restoreErrorMessage(e), 'error', { duration: 5000 })
    } finally {
      setJsonBusy(false)
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportBusy(true)
    // 增量导入前仍自动导出一份当前数据备份，防误导入后无法回头
    try {
      await exportJsonBackup()
      setLastBackupAt(getLastBackupAt())
    } catch {
      toast(t('settings.autoBackupFailed'), 'error')
      setImportBusy(false)
      e.target.value = ''
      return
    }
    try {
      const result = await importAllCsv(file)
      toast(
        t('settings.importSuccess', {
          babies: result.babies,
          skipped: result.skipped,
          feedings: result.feedings,
          diapers: result.diapers,
          pumpings: result.pumpings,
          sleeps: result.sleeps,
          growths: result.growths,
          solidFoods: result.solidFoods,
          medications: result.medications,
          vaccinations: result.vaccinations,
          temperatures: result.temperatures,
          milestones: result.milestones,
        }),
        'success',
        { duration: 5000 },
      )
      setRecordCounts(await countAllRecords())
      await refreshStorageStatus()
    } catch {
      toast(t('settings.importFailed'), 'error')
    } finally {
      setImportBusy(false)
      if (importFileRef.current) importFileRef.current.value = ''
    }
  }

  async function confirmClearAll() {
    setClearBusy(true)
    try {
      await clearAllData()
      // 同步重置内存中的当前宝宝，避免残留旧 id 在后续导入时"巧合命中"
      setActiveBabyId(null)
      localStorage.removeItem('babysitter.activeBabyId')
      setRecordCounts({ ...EMPTY_COUNTS })
      await refreshStorageStatus()
      setClearAllConfirm(false)
    } finally {
      setClearBusy(false)
    }
  }

  return (
    <div className="card">
      <p className={s['data-tip']}>{t('settings.dataTip')}</p>
      {storage && (
        <div className={s['storage-status']}>
          <p className={s['storage-line']}>
            <span className={s['storage-label']}>{t('settings.storageTitle')}</span>
            <span className={s['storage-value']}>{storageUsageText}</span>
          </p>
          {storagePersistText && (
            <p className={`${s['data-tip']} ${s['storage-persist']}`}>{storagePersistText}</p>
          )}
          {storage.supported && !storage.persisted && (
            <button
              className="btn btn-outline btn-block"
              disabled={storageBusy}
              onClick={enablePersistentStorage}
            >
              {t('settings.storagePersist')}
            </button>
          )}
        </div>
      )}
      <div className={s['data-counts']}>
        <span>
          {t('log.filters.feeding')} {t('common.records', { n: recordCounts.feedings })}
        </span>
        <span>
          {t('log.filters.diaper')} {t('common.records', { n: recordCounts.diapers })}
        </span>
        <span>
          {t('log.filters.pumping')} {t('common.records', { n: recordCounts.pumpings })}
        </span>
        <span>
          {t('log.filters.sleep')} {t('common.records', { n: recordCounts.sleeps })}
        </span>
        <span>
          {t('log.filters.growth')} {t('common.records', { n: recordCounts.growths })}
        </span>
        <span>
          {t('log.filters.solidFood')} {t('common.records', { n: recordCounts.solidFoods })}
        </span>
        <span>
          {t('log.filters.medication')} {t('common.records', { n: recordCounts.medications })}
        </span>
        <span>
          {t('log.filters.vaccination')} {t('common.records', { n: recordCounts.vaccinations })}
        </span>
        <span>
          {t('log.filters.temperature')} {t('common.records', { n: recordCounts.temperatures })}
        </span>
        <span>
          {t('log.filters.milestone')} {t('common.records', { n: recordCounts.milestones })}
        </span>
      </div>
      <div className={s['data-actions']}>
        <p className={s['data-tip']}>{t('settings.jsonTip')}</p>
        <p className={s['data-tip']}>
          {lastBackupAt
            ? t('settings.lastBackup', { date: formatDate(lastBackupAt) })
            : t('settings.neverBackup')}
        </p>
        <div className={`${s['reminder-block']} ${s['backup-remind']}`}>
          <ReminderToggle
            title={t('settings.backupRemindTitle')}
            sub={t('settings.backupRemindSub')}
            enabled={backupRemindEnabled}
            onToggle={toggleBackupRemind}
          />
        </div>
        <button className="btn btn-primary btn-block" onClick={handleExportJson}>
          {t('settings.exportJson')}
        </button>
        <button
          className="btn btn-outline btn-block"
          disabled={jsonBusy}
          onClick={() => jsonFileRef.current?.click()}
        >
          {t('settings.importJson')}
        </button>
        <input ref={jsonFileRef} type="file" accept=".json,application/json" hidden onChange={handleJsonFile} />
        <button className="btn btn-primary btn-block" disabled={!activeBaby} onClick={handleExportBabyCsv}>
          <span className={s['btn-label']}>
            {activeBaby ? t('settings.exportBabyCsv', { name: activeBaby.name }) : t('common.noBaby')}
          </span>
        </button>
        <button className="btn btn-outline btn-block" onClick={handleExportAllCsv}>
          {t('settings.exportAllCsv')}
        </button>
        <button className="btn btn-outline btn-block" disabled={importBusy} onClick={() => importFileRef.current?.click()}>
          {importBusy ? t('common.importing') : t('common.importCsv')}
        </button>
        <input ref={importFileRef} type="file" accept=".csv,text/csv" hidden onChange={handleImportFile} />
        {exportSuccess && <p className={s['export-ok']}>{t('settings.exportOk')}</p>}
        <button className="btn btn-danger-soft btn-block" onClick={() => setClearAllConfirm(true)}>
          {t('settings.clearAll')}
        </button>
      </div>

      {/* 从 JSON 备份恢复确认 */}
      <ConfirmModal
        show={jsonImportPending !== null}
        title={t('settings.restoreConfirmTitle')}
        text={restoreConfirmText()}
        confirmLabel={t('settings.confirmRestore')}
        busy={jsonBusy}
        onClose={() => setJsonImportPending(null)}
        onConfirm={confirmJsonImport}
      />

      {/* 清空数据确认 */}
      <ConfirmModal
        show={clearAllConfirm}
        title={t('settings.clearConfirmTitle')}
        text={t('settings.clearConfirmText')}
        confirmLabel={t('settings.confirmClear')}
        busy={clearBusy}
        onClose={() => setClearAllConfirm(false)}
        onConfirm={confirmClearAll}
      />
    </div>
  )
}
