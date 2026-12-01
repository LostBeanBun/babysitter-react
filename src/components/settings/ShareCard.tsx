'use client'

/**
 * 设置页「分享给朋友」卡片：优先调用系统分享，不支持时降级复制链接。
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { copyText } from '@/utils/clipboard'
import s from './ShareCard.module.css'

export default function ShareCard() {
  const { t } = useTranslation()
  const [shareFeedback, setShareFeedback] = useState<string | null>(null)

  async function handleShare() {
    setShareFeedback(null)
    const { origin, pathname } = window.location
    const url = `${origin}${pathname}`
    const text = `${t('settings.shareText')} ${url}`
    if (navigator.share) {
      try {
        await navigator.share({ title: t('settings.shareTitle'), text, url })
        return
      } catch (e) {
        // 用户主动取消分享（AbortError）时静默退出，不降级复制
        if ((e as Error)?.name === 'AbortError') return
      }
    }
    // 降级：复制推荐语 + 链接到剪贴板
    const copied = await copyText(text)
    setShareFeedback(copied ? t('common.copied') : `${t('settings.shareFallback')} ${url}`)
    window.setTimeout(() => setShareFeedback(null), 3000)
  }

  return (
    <div className="card">
      <p className={s['data-tip']}>{t('settings.shareTip')}</p>
      <button className="btn btn-primary btn-block" onClick={handleShare}>
        {t('settings.shareBtn')}
      </button>
      {shareFeedback && <p className={s['export-ok']}>{shareFeedback}</p>}
    </div>
  )
}
