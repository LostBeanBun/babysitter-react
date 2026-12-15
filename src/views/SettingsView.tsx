'use client'

import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '@/components/common/PageHeader'
import BabyListCard from '@/components/settings/BabyListCard'
import DataManageCard from '@/components/settings/DataManageCard'
import ReminderCard from '@/components/settings/ReminderCard'
import ReminderToggle from '@/components/settings/ReminderToggle'
import ShareCard from '@/components/settings/ShareCard'
import AboutCard from '@/components/settings/AboutCard'
import { useDst, toggleDstEnabled } from '@/hooks/useDst'
import { useBabies } from '@/stores/baby'
import s from './SettingsView.module.css'

export default function SettingsView() {
  const { t } = useTranslation()
  const { activeBaby } = useBabies()
  const dst = useDst()

  useEffect(() => {
    document.title = `${t('nav.settings')} · ${t('app.name')}`
  }, [t])

  return (
    <div className={`page ${s['settings-page']}`}>
      <PageHeader />

      {/* 宝宝管理 */}
      <p className="section-title">{t('settings.babyManage')}</p>
      <BabyListCard />

      {/* 提醒设置 */}
      <p className="section-title">{t('settings.reminderSectionTitle')}</p>
      <ReminderCard activeBaby={activeBaby ?? null} />

      {/* 偏好设置 */}
      <p className="section-title">{t('settings.preferences')}</p>
      <div className="card">
        <ReminderToggle
          title={t('settings.dstTitle')}
          sub={t('settings.dstSub')}
          enabled={dst}
          onToggle={toggleDstEnabled}
        />
      </div>

      {/* 分享给朋友 */}
      <p className="section-title">{t('settings.shareSection')}</p>
      <ShareCard />

      {/* 数据管理 */}
      <p className="section-title">{t('settings.dataManage')}</p>
      <DataManageCard activeBaby={activeBaby ?? null} />

      {/* 关于 */}
      <p className="section-title">{t('settings.about')}</p>
      <AboutCard />
    </div>
  )
}
