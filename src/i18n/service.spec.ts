import { describe, it, expect, vi, beforeEach } from 'vitest'
import i18n from '@/i18n'
import { serviceT, serviceLocale } from './service'

const state = vi.hoisted(() => ({
  calls: 0,
  locale: { value: 'zh-CN' },
  messages: {
    'zh-CN': { 'duration.minute': '分钟', greet: '你好 {name}' },
    'en-US': { 'duration.minute': 'min', greet: 'Hi {name}' },
  } as Record<string, Record<string, string>>,
}))

vi.mock('@/i18n', () => ({
  default: {
    global: {
      locale: state.locale,
      t: (key: string, options?: Record<string, unknown>) => {
        state.calls++
        const table = state.messages[state.locale.value] ?? {}
        let text = table[key] ?? key
        for (const [k, v] of Object.entries(options ?? {})) text = text.replace(`{${k}}`, String(v))
        return text
      },
    },
  },
}))

const adapter = i18n as unknown as { global: { locale: { value: string } } }

beforeEach(() => {
  adapter.global.locale.value = 'zh-CN'
  state.calls = 0
})

describe('serviceT', () => {
  it('无参文案命中缓存，只翻译一次', () => {
    expect(serviceT('duration.minute')).toBe('分钟')
    expect(serviceT('duration.minute')).toBe('分钟')
    expect(state.calls).toBe(1)
    expect(serviceLocale()).toBe('zh-CN')
  })

  it('语言切换后缓存失效，返回新语言文案', () => {
    expect(serviceT('duration.minute')).toBe('分钟')
    adapter.global.locale.value = 'en-US'
    expect(serviceT('duration.minute')).toBe('min')
    expect(serviceLocale()).toBe('en-US')
  })

  it('带参文案不缓存，按入参插值', () => {
    expect(serviceT('greet', { name: 'A' })).toBe('你好 A')
    expect(serviceT('greet', { name: 'B' })).toBe('你好 B')
    expect(state.calls).toBe(2)
  })
})
