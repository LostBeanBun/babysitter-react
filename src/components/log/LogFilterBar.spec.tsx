/**
 * 记录页筛选栏：类型下拉、单日筛选面板、日期标签与清除。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import i18n from '@/i18n'
import { flush, render, typeInto, type RenderResult } from '@/test/render'
import { KIND_META, RECORD_KINDS } from '@/constants'
import LogFilterBar, { type LogFilterKey } from './LogFilterBar'

const t = (key: string, params?: Record<string, unknown>) => i18n.t(key, params ?? {})

const TODAY = new Date()
const TODAY_START = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate()).getTime()
const OTHER_START = new Date(2026, 0, 2).getTime()

let rendered: RenderResult | null = null

function mountBar(
  filter: LogFilterKey = 'all',
  dateFilter: number | null = null,
  onChange: { filter?: (value: LogFilterKey) => void; date?: (value: number | null) => void } = {},
): void {
  rendered = render(
    <LogFilterBar
      filter={filter}
      dateFilter={dateFilter}
      onFilterChange={onChange.filter ?? (() => {})}
      onDateFilterChange={onChange.date ?? (() => {})}
    />,
  )
}

function toggle(): HTMLButtonElement {
  const btn = document.body.querySelector<HTMLButtonElement>(
    `button[aria-label="${t('log.dateFilter')}"]`,
  )
  if (!btn) throw new Error('未找到日期筛选按钮')
  return btn
}

function changeSelect(el: HTMLSelectElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set
  act(() => {
    setter?.call(el, value)
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
  vi.unstubAllGlobals()
})

describe('LogFilterBar', () => {
  it('类型下拉包含全部与所有记录类型', async () => {
    mountBar()
    await flush()
    const options = Array.from(document.body.querySelectorAll<HTMLOptionElement>('option'))
    expect(options).toHaveLength(RECORD_KINDS.length + 1)
    expect(options[0]!.textContent).toBe(t('log.filters.all'))
    expect(options.map((o) => o.value)).toEqual(['all', ...RECORD_KINDS])
    expect(options[1]!.textContent).toBe(t(KIND_META[RECORD_KINDS[0]!].labelKey))
  })

  it('切换类型发出 onFilterChange', async () => {
    const filter = vi.fn()
    mountBar('all', null, { filter })
    await flush()
    changeSelect(document.body.querySelector('select')!, 'feeding')
    expect(filter).toHaveBeenCalledWith('feeding')
  })

  it('日期筛选展示今天 / 月日标签', async () => {
    mountBar('all', TODAY_START)
    await flush()
    expect(document.body.querySelector('[class*="date-selected-label"]')?.textContent).toBe(
      t('log.dateToday'),
    )
    rendered!.rerender(
      <LogFilterBar
        filter="all"
        dateFilter={OTHER_START}
        onFilterChange={() => {}}
        onDateFilterChange={() => {}}
      />,
    )
    expect(document.body.querySelector('[class*="date-selected-label"]')?.textContent).toBe('1/2')
  })

  it('展开日期面板后选择日期发出时间戳', async () => {
    const date = vi.fn()
    mountBar('all', null, { date })
    await flush()
    toggle().click()
    await flush()
    const input = document.body.querySelector<HTMLInputElement>('input[type="date"]')
    expect(input).not.toBeNull()
    expect(toggle().className).toContain('active')
    typeInto(input!, '2026-01-02')
    expect(date).toHaveBeenCalledWith(OTHER_START)
  })

  it('清除日期发出 null', async () => {
    const date = vi.fn()
    mountBar('all', OTHER_START, { date })
    await flush()
    toggle().click()
    await flush()
    const clear = document.body.querySelector<HTMLButtonElement>(
      `button[aria-label="${t('log.dateClear')}"]`,
    )!
    clear.click()
    expect(date).toHaveBeenCalledWith(null)
  })
})
