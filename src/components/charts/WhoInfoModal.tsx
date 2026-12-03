'use client'

/**
 * WHO 生长曲线说明弹窗：P3–P97 区间含义与参考范围说明。
 */
import { useTranslation } from 'react-i18next'
import BaseModal from '@/components/common/BaseModal'
import s from './WhoInfoModal.module.css'

export interface WhoInfoModalProps {
  show: boolean
  onClose: () => void
}

export default function WhoInfoModal({ show, onClose }: WhoInfoModalProps) {
  const { t } = useTranslation()

  return (
    <BaseModal show={show} title={t('stats.whoInfoTitle')} onClose={onClose}>
      <div className={s['who-info']}>
        <p className={s['who-intro']}>{t('stats.whoIntro')}</p>
        <ul className={s['who-list']}>
          <li>
            <b>P3</b>
            <span>{t('stats.whoP3')}</span>
          </li>
          <li>
            <b>P15</b>
            <span>{t('stats.whoP15')}</span>
          </li>
          <li>
            <b>P50</b>
            <span>{t('stats.whoP50')}</span>
          </li>
          <li>
            <b>P85</b>
            <span>{t('stats.whoP85')}</span>
          </li>
          <li>
            <b>P97</b>
            <span>{t('stats.whoP97')}</span>
          </li>
        </ul>
        <p className={s['who-range']}>{t('stats.whoRange')}</p>
      </div>
    </BaseModal>
  )
}
