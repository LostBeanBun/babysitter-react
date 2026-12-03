'use client'

/**
 * 记录删除确认弹窗：展示待删除记录的预览（图标 / 标题 / 详情 / 时间）。
 * 只负责展示，实际删除由父级在 onConfirm 中执行。
 */
import { useTranslation } from 'react-i18next'
import BaseModal from '@/components/common/BaseModal'
import { formatTime } from '@/utils/format'
import type { TimelineEntry } from '@/services/timeline'
import s from './RecordDeleteModal.module.css'

export interface RecordDeleteModalProps {
  entry: TimelineEntry | null
  onClose: () => void
  onConfirm: () => void
}

export default function RecordDeleteModal({ entry, onClose, onConfirm }: RecordDeleteModalProps) {
  const { t } = useTranslation()

  return (
    <BaseModal show={entry !== null} title={t('common.deleteRecord')} onClose={onClose}>
      <p className={s['confirm-text']}>{t('log.deleteSimple')}</p>
      {entry && (
        <div className={s['confirm-record']}>
          <span className={s['confirm-record-icon']} style={{ background: entry.color + '22' }}>
            {entry.icon}
          </span>
          <div className={s['confirm-record-body']}>
            <p className={s['confirm-record-title']}>{entry.title}</p>
            <p className={s['confirm-record-detail']}>{entry.detail}</p>
            <p className={s['confirm-record-time']}>{entry.timeLabel ?? formatTime(entry.time)}</p>
          </div>
        </div>
      )}
      <div className={s['confirm-actions']}>
        <button className="btn btn-outline" onClick={onClose}>
          {t('common.cancel')}
        </button>
        <button className="btn btn-danger-soft" onClick={onConfirm}>
          {t('log.confirmDelete')}
        </button>
      </div>
    </BaseModal>
  )
}
