'use client'

/**
 * 危险操作确认弹窗：删除宝宝 / 恢复备份 / 清空数据共用。
 * 只负责展示文案与两个按钮，具体动作由父级在 onConfirm 中执行。
 */
import { useTranslation } from 'react-i18next'
import BaseModal from '@/components/common/BaseModal'
import s from './ConfirmModal.module.css'

export interface ConfirmModalProps {
  show: boolean
  title: string
  text: string
  confirmLabel: string
  /** 执行中禁用确认按钮，防重复提交 */
  busy?: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function ConfirmModal({
  show,
  title,
  text,
  confirmLabel,
  busy,
  onClose,
  onConfirm,
}: ConfirmModalProps) {
  const { t } = useTranslation()

  return (
    <BaseModal show={show} title={title} onClose={onClose}>
      <p className={s['confirm-text']}>{text}</p>
      <div className={s['form-actions']}>
        <button className="btn btn-outline" onClick={onClose}>
          {t('common.cancel')}
        </button>
        <button className="btn btn-danger-soft" disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </BaseModal>
  )
}
