'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '@/components/common/PageHeader'
import BabyEditModal from '@/components/settings/BabyEditModal'
import ConfirmModal from '@/components/settings/ConfirmModal'
import DataManageCard from '@/components/settings/DataManageCard'
import ReminderCard from '@/components/settings/ReminderCard'
import ShareCard from '@/components/settings/ShareCard'
import AboutCard from '@/components/settings/AboutCard'
import { clearBabyData, db } from '@/db'
import { useBabies } from '@/stores/baby'
import { toast } from '@/stores/toast'
import type { Baby } from '@/types'
import s from './SettingsView.module.css'

export default function SettingsView() {
  const { t } = useTranslation()
  const { babies, activeBaby, activeBabyId, setActiveBabyId } = useBabies()

  useEffect(() => {
    document.title = `${t('nav.settings')} · ${t('app.name')}`
  }, [t])

  const [babyModal, setBabyModal] = useState<{ mode: 'add' | 'edit'; baby?: Baby } | null>(null)
  const [deleteBabyConfirm, setDeleteBabyConfirm] = useState<Baby | null>(null)

  function openAddBaby() {
    setBabyModal({ mode: 'add' })
  }

  function openEditBaby(b: Baby) {
    setBabyModal({ mode: 'edit', baby: b })
  }

  async function confirmDeleteBaby() {
    const id = deleteBabyConfirm?.id
    if (id == null) return
    await clearBabyData(id)
    await db.babies.delete(id)
    if (activeBabyId === id) setActiveBabyId(null)
    setDeleteBabyConfirm(null)
  }

  function babyAge(b: Baby): string {
    if (!b.birthDate) return t('settings.noBirthDate')
    // eslint-disable-next-line react-hooks/purity -- 年龄计算依赖当前时刻，渲染时读取即可
    const diff = Date.now() - new Date(b.birthDate + 'T00:00:00').getTime()
    if (diff < 0) return t('settings.birthdayUpcoming')
    const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30.44))
    if (months < 1) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      return t('settings.ageDays', { n: days })
    }
    if (months < 12) return t('settings.ageMonths', { n: months })
    const years = Math.floor(months / 12)
    return t('settings.ageYears', { years, months: months % 12 })
  }

  return (
    <div className={`page ${s['settings-page']}`}>
      <PageHeader />

      {/* 宝宝管理 */}
      <p className="section-title">{t('settings.babyManage')}</p>
      <div className="card">
        <div className={s['baby-list']}>
          {babies.map((b) => (
            <div
              key={b.id}
              className={`${s['baby-item']} ${b.id === activeBabyId ? s.active : ''}`}
              onClick={() => b.id != null && setActiveBabyId(b.id)}
            >
              <div className={s['baby-avatar']} style={{ background: b.avatarColor }}>
                {b.avatar ?? b.name[0]}
              </div>
              <div className={s['baby-info']}>
                <p className={s['baby-name']}>
                  {b.name}
                  {b.id === activeBabyId ? t('common.current') : ''}
                </p>
                <p className={s['baby-meta']}>
                  {b.gender
                    ? t(b.gender === 'boy' ? 'settings.genderBoy' : 'settings.genderGirl')
                    : t('settings.genderUnknown')}
                  · {babyAge(b)}
                </p>
              </div>
              <div className={s['baby-actions']}>
                <button
                  className={s['icon-btn']}
                  title={t('common.edit')}
                  onClick={(e) => {
                    e.stopPropagation()
                    openEditBaby(b)
                  }}
                >
                  ✏️
                </button>
                <button
                  className={s['icon-btn']}
                  title={t('common.delete')}
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeleteBabyConfirm(b)
                  }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
        <button className="btn btn-outline btn-block" onClick={openAddBaby}>
          + {t('settings.addBaby')}
        </button>
      </div>

      {/* 提醒设置 */}
      <p className="section-title">{t('settings.reminderSectionTitle')}</p>
      <ReminderCard activeBaby={activeBaby ?? null} />

      {/* 分享给朋友 */}
      <p className="section-title">{t('settings.shareSection')}</p>
      <ShareCard />

      {/* 数据管理 */}
      <p className="section-title">{t('settings.dataManage')}</p>
      <DataManageCard activeBaby={activeBaby ?? null} />

      {/* 关于 */}
      <p className="section-title">{t('settings.about')}</p>
      <AboutCard />

      {/* 宝宝编辑弹窗 */}
      <BabyEditModal
        show={babyModal !== null}
        mode={babyModal?.mode ?? 'add'}
        baby={babyModal?.baby ?? null}
        onClose={() => setBabyModal(null)}
      />

      {/* 删除宝宝确认 */}
      <ConfirmModal
        show={deleteBabyConfirm !== null}
        title={t('settings.deleteBabyTitle')}
        text={t('settings.deleteBabyText', { name: deleteBabyConfirm?.name ?? '' })}
        confirmLabel={t('log.confirmDelete')}
        onClose={() => setDeleteBabyConfirm(null)}
        onConfirm={confirmDeleteBaby}
      />

    </div>
  )
}
