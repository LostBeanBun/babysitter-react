'use client'

/**
 * 时间轴单条记录：图标、标题、时间、详情与删除按钮。
 * 扁平列表与按天分组（时间轴节点）共用，仅图标样式不同。
 */
import { useTranslation } from 'react-i18next'
import type { TimelineEntry } from '@/services/timeline'
import { formatTime } from '@/utils/format'
import s from './TimelineItem.module.css'

export interface TimelineItemProps {
  entry: TimelineEntry
  /** 是否为分组时间轴样式（圆点节点 + 类型主色描边） */
  timeline?: boolean
  /** 正在等待删除确认：整条高亮并脉冲 */
  deleting?: boolean
  /** 刚保存：轻闪提示 */
  saved?: boolean
  /** 当前选中：持续高亮 */
  selected?: boolean
  onEdit?: (entry: TimelineEntry) => void
  onDelete?: (entry: TimelineEntry) => void
}

export default function TimelineItem({
  entry,
  timeline,
  deleting,
  saved,
  selected,
  onEdit,
  onDelete,
}: TimelineItemProps) {
  const { t } = useTranslation()

  const classes = [s['tl-item']]
  if (timeline) classes.push(s['tl-timeline-item'])
  if (deleting) classes.push(s['tl-deleting'])
  if (saved) classes.push(s['tl-saved'])
  if (selected) classes.push(s['tl-selected'])

  return (
    <div
      className={classes.join(' ')}
      aria-current={selected ? 'true' : undefined}
      onClick={() => onEdit?.(entry)}
    >
      <div
        className={`${s['tl-icon']}${timeline ? ` ${s['tl-timeline-node']}` : ''}`}
        style={
          timeline
            ? { color: entry.kindColor, borderColor: entry.kindColor }
            : { background: entry.color + '22' }
        }
      >
        <span>{entry.icon}</span>
      </div>
      <div className={s['tl-body']}>
        <div className={s['tl-title-row']}>
          <span className={s['tl-title']}>{entry.title}</span>
          <span className={s['tl-time']}>{entry.timeLabel ?? formatTime(entry.time)}</span>
        </div>
        <p className={s['tl-detail']}>{entry.detail}</p>
      </div>
      <button
        className={s['tl-delete']}
        aria-label={t('timeline.deleted')}
        onClick={(ev) => {
          ev.stopPropagation()
          onDelete?.(entry)
        }}
      >
        ✕
      </button>
    </div>
  )
}
