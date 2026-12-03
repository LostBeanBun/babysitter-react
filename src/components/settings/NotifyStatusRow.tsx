'use client'

/**
 * 通知权限状态行：按状态展示说明文案与色调圆点。
 * 文案覆盖已授权 / 未决定 / 已拒绝 / iOS 未安装 / 不支持五种情况。
 */
import { useTranslation } from 'react-i18next'
import type { NotifyStatus } from '@/services/notification'
import s from './NotifyStatusRow.module.css'

export interface NotifyStatusRowProps {
  status: NotifyStatus
}

export default function NotifyStatusRow({ status }: NotifyStatusRowProps) {
  const { t } = useTranslation()

  const text =
    status === 'granted'
      ? t('settings.notifyGranted')
      : status === 'default'
        ? t('settings.notifyDefault')
        : status === 'denied'
          ? t('settings.notifyDenied')
          : status === 'ios-install'
            ? t('settings.notifyIosInstall')
            : t('settings.notifyUnsupported')

  const tone =
    status === 'granted' ? 'ok' : status === 'denied' ? 'danger' : status === 'default' || status === 'ios-install' ? 'warn' : 'muted'

  return (
    <div className={`${s['notify-status']} ${s[`notify-status--${tone}`] ?? ''}`}>
      <span className={s['notify-dot']} aria-hidden="true" />
      <span className={s['notify-text']}>{text}</span>
    </div>
  )
}
