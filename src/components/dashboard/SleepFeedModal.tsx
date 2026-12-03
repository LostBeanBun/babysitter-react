'use client'

/**
 * 奶睡一键弹窗：一次提交组合记录一条喂养 + 一段小睡。
 * 校验失败时在对应字段下展示错误，成功后关闭并重置表单。
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '@/db'
import { useBabies } from '@/stores/baby'
import BaseModal from '@/components/common/BaseModal'
import { useActiveTimer } from '@/hooks/useActiveTimer'
import { useFormErrors } from '@/hooks/useFormErrors'
import { useFormSubmit } from '@/hooks/useFormSubmit'
import { toDateTimeLocal, fromDateTimeLocal } from '@/utils/format'
import { FEED_TYPE_LABELS } from '@/constants'
import type { FeedType } from '@/types'
import s from './SleepFeedModal.module.css'

const FEED_TYPE_CHOICES = Object.entries(FEED_TYPE_LABELS).map(([value, label]) => ({
  value: value as FeedType,
  label,
}))

export interface SleepFeedModalProps {
  show: boolean
  onClose: () => void
}

export default function SleepFeedModal({ show, onClose }: SleepFeedModalProps) {
  const { t } = useTranslation()
  const { activeBabyId } = useBabies()
  const activeTimer = useActiveTimer()

  const [sfType, setSfType] = useState<FeedType>('breast')
  const [sfAmount, setSfAmount] = useState('')
  const [sfStart, setSfStart] = useState(() => toDateTimeLocal(Date.now()))
  const [sfSleepEnd, setSfSleepEnd] = useState(() => toDateTimeLocal(Date.now() + 2 * 3600_000))
  const [sfNotes, setSfNotes] = useState('')
  const sfErr = useFormErrors()

  function resetForm() {
    setSfType('breast')
    setSfAmount('')
    setSfStart(toDateTimeLocal(Date.now()))
    setSfSleepEnd(toDateTimeLocal(Date.now() + 2 * 3600_000))
    setSfNotes('')
  }

  function close() {
    activeTimer.reset()
    onClose()
  }

  async function save() {
    sfErr.clearAll()
    const start = fromDateTimeLocal(sfStart)
    const end = fromDateTimeLocal(sfSleepEnd)
    if (start == null || isNaN(start)) {
      sfErr.set('start', t('dashboard.selectStart'))
      return
    }
    if (end == null || isNaN(end) || end <= start) {
      sfErr.set('sleepEnd', t('dashboard.sleepEndAfter'))
      return
    }
    let amount: number | undefined
    if (sfType === 'bottle_formula' || sfType === 'bottle_breastmilk') {
      amount = sfAmount ? Number(sfAmount) : undefined
      if (amount !== undefined && (isNaN(amount) || amount <= 0)) {
        sfErr.set('amount', t('dashboard.invalidAmount'))
        return
      }
    }
    if (activeBabyId == null) return
    const ts = Date.now()
    await db.feedings.add({
      babyId: activeBabyId,
      type: sfType,
      side: sfType === 'breast' ? 'both' : undefined,
      startTime: start,
      amount,
      createdAt: ts,
      updatedAt: ts,
    })
    await db.sleeps.add({
      babyId: activeBabyId,
      type: 'nap',
      startTime: start,
      endTime: end,
      duration: end - start,
      notes: sfNotes || undefined,
      createdAt: ts,
      updatedAt: ts,
    })
    activeTimer.reset()
    resetForm()
    onClose()
  }

  const { formRef, onSubmit } = useFormSubmit(save)

  return (
    <BaseModal show={show} title={t('dashboard.sleepFeedTitle')} onClose={close}>
      <form ref={formRef} onSubmit={onSubmit}>
        <div className="form-field">
          <label className="form-label">{t('feed.typeLabel')}</label>
          <select
            value={sfType}
            className="form-input"
            onChange={(e) => setSfType(e.target.value as FeedType)}
          >
            {FEED_TYPE_CHOICES.map((c) => (
              <option key={c.value} value={c.value}>
                {t(c.label)}
              </option>
            ))}
          </select>
        </div>
        {(sfType === 'bottle_formula' || sfType === 'bottle_breastmilk') && (
          <div className={`form-field${sfErr.has('amount') ? ' has-error' : ''}`}>
            <label className="form-label">{t('dashboard.sleepFeedAmount')}</label>
            <input
              value={sfAmount}
              type="number"
              min="0"
              step="5"
              placeholder={t('dashboard.sleepFeedAmountPh')}
              className="form-input"
              inputMode="numeric"
              onChange={(e) => {
                setSfAmount(e.target.value)
                sfErr.clear('amount')
              }}
            />
            {sfErr.get('amount') && <p className="field-error">{sfErr.get('amount')}</p>}
          </div>
        )}
        <div className={`form-field${sfErr.has('start') ? ' has-error' : ''}`}>
          <label className="form-label">{t('feed.startLabel')}</label>
          <input
            value={sfStart}
            type="datetime-local"
            step="1"
            placeholder={t('common.selectDateTime')}
            className="form-input"
            onChange={(e) => {
              setSfStart(e.target.value)
              sfErr.clear('start')
            }}
          />
          {sfErr.get('start') && <p className="field-error">{sfErr.get('start')}</p>}
        </div>
        <div className={`form-field${sfErr.has('sleepEnd') ? ' has-error' : ''}`}>
          <label className="form-label">{t('sleep.endLabel')}</label>
          <input
            value={sfSleepEnd}
            type="datetime-local"
            step="1"
            placeholder={t('common.selectDateTime')}
            className="form-input"
            onChange={(e) => {
              setSfSleepEnd(e.target.value)
              sfErr.clear('sleepEnd')
            }}
          />
          {sfErr.get('sleepEnd') && <p className="field-error">{sfErr.get('sleepEnd')}</p>}
        </div>
        <div className="form-field">
          <label className="form-label">
            {t('sleep.notesLabel')}（{t('common.optional')}）
          </label>
          <input
            value={sfNotes}
            type="text"
            placeholder={t('dashboard.sleepFeedNotesPh')}
            className="form-input"
            onChange={(e) => setSfNotes(e.target.value)}
          />
        </div>
        <div className={s['form-actions']}>
          <button type="button" className="btn btn-outline" onClick={close}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn btn-primary">
            {t('dashboard.oneTapRecord')}
          </button>
        </div>
      </form>
    </BaseModal>
  )
}
