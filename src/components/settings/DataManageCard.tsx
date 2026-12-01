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
  importJsonBackup,
  isBackupRemindEnabled,
  setBackupRemindEnabled,
} from '@/services/backup'
import { formatDate } from '@/utils/format'
import { useBabies } from '@/stores/baby'
import { toast } from '@/stores/toast'
import ConfirmModal from '@/components/settings/ConfirmModal'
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
  const [jsonImportPending, setJsonImportPending] = useState<File | null>(null)
  const jsonFileRef = useRef<HTMLInputElement | null>(null)
  /** 首页备份提醒开关（关闭后永久不再提示，可随时再打开） */
  const [backupRemindEnabled, setBackupRemindEnabledState] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function loadCounts() {
      const counts = await countAllRecords()
      if (!cancelled) setRecordCounts(counts)
    }
    loadCounts()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 客户端 localStorage 初始化
    setLastBackupAt(getLastBackupAt())
    setBackupRemindEnabledState(isBackupRemindEnabled())
    return () => {
      cancelled = true
    }
  }, [])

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

  function handleJsonFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) setJsonImportPending(file)
    e.target.value = ''
  }

  /** 备份文件校验错误码 → 文案（服务层抛出的是错误码字符串） */
  function restoreErrorMessage(e: unknown): string {
    if (e === 'invalidJson') return t('settings.restoreInvalid')
    if (e === 'notBackup') return t('settings.restoreNotBackup')
    if (e === 'tooNew') return t('settings.restoreTooNew')
    return t('settings.restoreFailed')
  }

  async function confirmJsonImport() {
    const file = jsonImportPending
    if (!file) return
    setJsonBusy(true)
    try {
      const result = await importJsonBackup(file)
      setLastBackupAt(getLastBackupAt())
      setRecordCounts(await countAllRecords())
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
      setClearAllConfirm(false)
    } finally {
      setClearBusy(false)
    }
  }

  return (
    <div className="card">
      <p className={s['data-tip']}>{t('settings.dataTip')}</p>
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
          <div className={s['reminder-row']}>
            <div className={s['reminder-info']}>
              <p className={s['reminder-title']}>{t('settings.backupRemindTitle')}</p>
              <p className={s['reminder-sub']}>{t('settings.backupRemindSub')}</p>
            </div>
            <button
              className={`${s.switch} ${backupRemindEnabled ? s.on : ''}`}
              role="switch"
              aria-checked={backupRemindEnabled}
              onClick={toggleBackupRemind}
            >
              <span className={s['switch-knob']} />
            </button>
          </div>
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
        text={t('settings.restoreConfirmText')}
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
