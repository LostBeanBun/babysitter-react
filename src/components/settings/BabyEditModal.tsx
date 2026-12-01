'use client'

/**
 * 宝宝资料编辑弹窗：新增 / 编辑共用，负责表单回填、必填校验与保存。
 * 从 SettingsView 拆出，父级只需控制开关与传入编辑对象。
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import BaseModal from '@/components/common/BaseModal'
import { BABY_AVATARS } from '@/constants'
import { db } from '@/db'
import { useBabies } from '@/stores/baby'
import { useFormErrors } from '@/hooks/useFormErrors'
import { useFormSubmit } from '@/hooks/useFormSubmit'
import type { Baby, BabyGender } from '@/types'
import s from './BabyEditModal.module.css'

export interface BabyEditModalProps {
  show: boolean
  mode: 'add' | 'edit'
  /** 编辑时的原始资料；新增为 null */
  baby?: Baby | null
  onClose: () => void
}

export default function BabyEditModal({ show, mode, baby, onClose }: BabyEditModalProps) {
  const { t } = useTranslation()
  const { addBaby } = useBabies()
  const err = useFormErrors()

  const [babyName, setBabyName] = useState('')
  const [babyGender, setBabyGender] = useState<BabyGender | ''>('')
  const [babyBirthDate, setBabyBirthDate] = useState('')
  const [babyAvatar, setBabyAvatar] = useState('')

  // 打开时用原始资料回填；只在 show 变化时同步，避免编辑中 liveQuery 刷新覆盖输入
  useEffect(() => {
    if (!show) return
    err.clearAll()
    /* eslint-disable react-hooks/set-state-in-effect -- 打开弹窗时一次性回填表单 */
    setBabyName(baby?.name ?? '')
    setBabyGender(baby?.gender ?? '')
    setBabyBirthDate(baby?.birthDate ?? '')
    setBabyAvatar(baby?.avatar ?? '')
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅在弹窗打开时回填
  }, [show])

  async function saveBaby() {
    err.clearAll()
    const name = babyName.trim()
    // 宝宝名称/出生日期必填，新增时性别必填（出生日期用于月龄换算与生长曲线参考线）
    if (!name) {
      err.set('name', t('settings.needName'))
      return
    }
    if (!babyBirthDate) {
      err.set('birthDate', t('settings.needBirthDate'))
      return
    }
    if (mode === 'add' && !babyGender) {
      err.set('gender', t('settings.needGender'))
      return
    }
    if (mode === 'edit' && baby?.id != null) {
      await db.babies.update(baby.id, {
        name,
        gender: babyGender || undefined,
        birthDate: babyBirthDate,
        avatar: babyAvatar || undefined,
      })
    } else {
      await addBaby(name, babyGender || undefined, babyBirthDate, undefined, undefined, babyAvatar || undefined)
    }
    onClose()
  }

  const { formRef, onSubmit } = useFormSubmit(saveBaby)

  return (
    <BaseModal
      show={show}
      title={mode === 'edit' ? t('settings.editBaby') : t('settings.addBaby')}
      onClose={onClose}
    >
      <form ref={formRef} onSubmit={onSubmit}>
        <div className={`form-field${err.has('name') ? ' has-error' : ''}`}>
          <label className="form-label">{t('settings.babyName')} *</label>
          <input
            value={babyName}
            type="text"
            placeholder={t('settings.babyNamePh')}
            className="form-input"
            onChange={(e) => {
              setBabyName(e.target.value)
              err.clear('name')
            }}
          />
          {err.get('name') && <p className="field-error">{err.get('name')}</p>}
        </div>
        <div className={`form-field${err.has('gender') ? ' has-error' : ''}`}>
          <label className="form-label">
            {t('settings.genderLabel')} {mode === 'add' ? '*' : ''}
          </label>
          <div className={s['gender-picker']} role="radiogroup">
            <button
              type="button"
              className={`${s['gender-option']} ${babyGender === 'boy' ? s.selected : ''}`}
              aria-checked={babyGender === 'boy'}
              role="radio"
              onClick={() => {
                setBabyGender('boy')
                err.clear('gender')
              }}
            >
              <span className={s['gender-emoji']}>👦</span>
              {t('settings.genderBoy')}
            </button>
            <button
              type="button"
              className={`${s['gender-option']} ${babyGender === 'girl' ? s.selected : ''}`}
              aria-checked={babyGender === 'girl'}
              role="radio"
              onClick={() => {
                setBabyGender('girl')
                err.clear('gender')
              }}
            >
              <span className={s['gender-emoji']}>👧</span>
              {t('settings.genderGirl')}
            </button>
          </div>
          {err.get('gender') && <p className="field-error">{err.get('gender')}</p>}
        </div>
        <div className={`form-field${err.has('birthDate') ? ' has-error' : ''}`}>
          <label className="form-label">{t('settings.birthDate')} *</label>
          <input
            value={babyBirthDate}
            type="date"
            placeholder={t('common.selectDate')}
            className="form-input"
            onChange={(e) => {
              setBabyBirthDate(e.target.value)
              err.clear('birthDate')
            }}
          />
          {err.get('birthDate') && <p className="field-error">{err.get('birthDate')}</p>}
        </div>
        <div className="form-field">
          <label className="form-label">{t('settings.avatarLabel')}</label>
          <div className={s['avatar-picker']}>
            {BABY_AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                className={`${s['avatar-option']} ${babyAvatar === a ? s.selected : ''}`}
                onClick={() => setBabyAvatar(a)}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className={s['form-actions']}>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn btn-primary">
            {t('settings.saveBaby')}
          </button>
        </div>
      </form>
    </BaseModal>
  )
}
