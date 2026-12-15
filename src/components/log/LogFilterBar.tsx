'use client'

/**
 * 记录页筛选栏：关键词搜索 + 类型下拉 + 单日筛选（日期面板 / 快捷显示 / 清除）。
 */
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KIND_META, RECORD_KINDS } from '@/constants'
import { startOfDay } from '@/utils/format'
import type { RecordKind } from '@/types'
import s from './LogFilterBar.module.css'

const filters = [
  { key: 'all' as const, labelKey: 'log.filters.all' },
  ...RECORD_KINDS.map((k) => ({ key: k, labelKey: KIND_META[k].labelKey })),
]

export type LogFilterKey = (typeof filters)[number]['key']

export interface LogFilterBarProps {
  filter: LogFilterKey
  /** null=全部，否则为单日 0 点时间戳 */
  dateFilter: number | null
  /** 关键词搜索（匹配标题 / 详情 / 备注） */
  query: string
  onFilterChange: (value: LogFilterKey) => void
  onDateFilterChange: (value: number | null) => void
  onQueryChange: (value: string) => void
}

export default function LogFilterBar({
  filter,
  dateFilter,
  query,
  onFilterChange,
  onDateFilterChange,
  onQueryChange,
}: LogFilterBarProps) {
  const { t } = useTranslation()

  /** 日期面板展开状态 */
  const [dateOpen, setDateOpen] = useState(false)
  const [customDate, setCustomDate] = useState('')
  const [todayStart] = useState(() => startOfDay(Date.now()))

  /** 当前日期筛选的显示标签 */
  const dateFilterLabel = useMemo(() => {
    if (!dateFilter) return ''
    if (dateFilter === todayStart) return t('log.dateToday')
    const d = new Date(dateFilter)
    return `${d.getMonth() + 1}/${d.getDate()}`
  }, [dateFilter, todayStart, t])

  function onDateChange(event: React.ChangeEvent<HTMLInputElement>) {
    const value = event.target.value
    setCustomDate(value)
    if (!value) return
    const ts = new Date(`${value}T00:00:00`).getTime()
    if (!isNaN(ts)) onDateFilterChange(ts)
  }

  function clearDateFilter() {
    onDateFilterChange(null)
    setCustomDate('')
  }

  return (
    <div className={s['log-filter-bar']}>
      <div className={s['search-field']}>
        <svg
          className={s['search-icon']}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          width="18"
          height="18"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={query}
          type="search"
          className={`form-input ${s['search-input']}`}
          placeholder={t('log.searchPlaceholder')}
          aria-label={t('log.searchLabel')}
          enterKeyHint="search"
          onChange={(e) => onQueryChange(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className={s['search-clear']}
            aria-label={t('log.searchClear')}
            title={t('log.searchClear')}
            onClick={() => onQueryChange('')}
          >
            ✕
          </button>
        )}
      </div>
      <div className={s['filter-toolbar']}>
        {!dateOpen ? (
          <>
            <label className={s['filter-select-label']} htmlFor="filter-select">
              {t('log.filterLabel')}
            </label>
            <select
              id="filter-select"
              value={filter}
              className={`form-input ${s['filter-select']}`}
              onChange={(e) => onFilterChange(e.target.value as LogFilterKey)}
            >
              {filters.map((f) => (
                <option key={f.key} value={f.key}>
                  {t(f.labelKey)}
                </option>
              ))}
            </select>
            {dateFilter !== null && <span className={s['date-selected-label']}>{dateFilterLabel}</span>}
          </>
        ) : (
          <div className={s['date-wrap']}>
            <div className={s['date-custom']}>
              <input
                value={customDate}
                type="date"
                className={`form-input ${s['date-input']}`}
                aria-label={t('log.dateFilter')}
                title={t('log.dateFilter')}
                onChange={onDateChange}
              />
              {dateFilter !== null && (
                <button
                  type="button"
                  className={s['date-clear']}
                  aria-label={t('log.dateClear')}
                  title={t('log.dateClear')}
                  onClick={clearDateFilter}
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}
        <button
          type="button"
          className={[s['date-toggle'], dateOpen ? s.active : '', dateFilter !== null ? s.filtered : '']
            .filter(Boolean)
            .join(' ')}
          title={t('log.dateFilter')}
          aria-label={t('log.dateFilter')}
          onClick={() => setDateOpen(!dateOpen)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            width="19"
            height="19"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </button>
      </div>
    </div>
  )
}
