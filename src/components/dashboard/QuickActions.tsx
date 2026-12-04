'use client'

/**
 * 首页快捷记录：固定顺序的记录按钮 + 奶睡一键入口。
 * 只负责展示与派发，表单弹窗由页面统一管理。
 */
import { useTranslation } from 'react-i18next'
import { KIND_META } from '@/constants'
import type { RecordKind } from '@/types'
import s from './QuickActions.module.css'

/** 快捷记录按钮（固定顺序；喂养 / 睡眠 / 换尿布已并入今日照护，不再重复展示） */
const QUICK_KINDS: RecordKind[] = [
  'pumping',
  'growth',
  'solidFood',
  'medication',
  'vaccination',
  'temperature',
  'milestone',
]

/** 样式类名与记录类型名有一处出入（pump） */
function quickCss(kind: RecordKind): string {
  if (kind === 'pumping') return 'pump'
  return kind
}

export interface QuickActionsProps {
  onAdd: (kind: RecordKind) => void
  onSleepFeed: () => void
}

export default function QuickActions({ onAdd, onSleepFeed }: QuickActionsProps) {
  const { t } = useTranslation()

  return (
    <>
      <div className={s['quick-actions']}>
        {QUICK_KINDS.map((kind) => (
          <button
            key={kind}
            className={`${s['quick-btn']} ${s[quickCss(kind)]}`}
            onClick={() => onAdd(kind)}
          >
            <span className={s['quick-icon']}>{KIND_META[kind].icon}</span>
            <span className={s['quick-label']}>{t(KIND_META[kind].labelKey)}</span>
          </button>
        ))}
      </div>

      <button className={`btn btn-outline ${s['sleep-feed-btn']}`} onClick={onSleepFeed}>
        <span className={s['sf-btn-icon']}>🍼😴</span>
        <span>{t('dashboard.sleepFeedButton')}</span>
      </button>
    </>
  )
}
